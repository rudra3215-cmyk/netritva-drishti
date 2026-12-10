import { afterEach, describe, expect, it } from "vitest";
import { AIRefusalError, BudgetExceededError, ClaudeProvider, knownIds, type ClaudeClient } from "@/lib/ai/claude/provider";
import { estimateCostUsd } from "@/lib/ai/claude/pricing";
import { loadPrompt, PROMPT_NAMES } from "@/lib/ai/claude/prompts";
import { getAI, realAiEnabled } from "@/lib/ai";
import type { BriefInput, ForecastInput, IssueCluster, MessageInput } from "@/lib/ai/types";

/**
 * The ClaudeProvider against a fake client: no network, no key. Each test
 * queues the answers the "model" gives, in order, and checks what the
 * provider keeps, retries or refuses.
 */
type Reply = { text?: string; stop?: string; category?: string; model?: string; usage?: Partial<{ input_tokens: number; output_tokens: number }> };

function fake(replies: Reply[]) {
  const calls: unknown[] = [];
  const client: ClaudeClient = {
    beta: {
      messages: {
        stream: (p) => {
          calls.push(p);
          const r = replies.shift();
          if (!r) throw new Error("No more fake replies");
          return {
            finalMessage: async () =>
              ({
                id: "msg_fake",
                type: "message",
                role: "assistant",
                model: r.model ?? "claude-opus-5-5",
                content: r.text === undefined ? [] : [{ type: "text", text: r.text, citations: null }],
                stop_reason: r.stop ?? "end_turn",
                stop_details: r.category ? { category: r.category } : null,
                stop_sequence: null,
                usage: { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, ...r.usage },
              }) as never,
          };
        },
      },
    },
  };
  return { client, calls };
}

const provider = (replies: Reply[], extra: { budgetTokens?: number } = {}) => {
  const f = fake(replies);
  return { ai: new ClaudeProvider({ client: f.client, sleep: async () => {}, budgetTokens: extra.budgetTokens ?? 1_000_000 }), calls: f.calls };
};

const cluster: IssueCluster = {
  seat: { id: "seat-1", number: 1, name: "Sample Seat" },
  topic: "water",
  trend: "rising",
  seatsReporting: 2,
  items: [
    { id: "src-a", title: "Tap dry for a week", text: "Sample report about water supply.", type: "field_report", outlet: null },
    { id: "src-b", title: "Tanker late again", text: "Sample news about tankers.", type: "news", outlet: "Sample Daily" },
  ],
};

describe("ClaudeProvider", () => {
  it("parses a valid answer and records tokens and cost", async () => {
    const { ai, calls } = provider([{ text: JSON.stringify({ title: "Water supply cut in ward 4", summary: "Taps have been dry for a week in the sample ward.", source_ids: ["src-a"] }) }]);
    const out = await ai.explainIssue(cluster);
    expect(out.source_ids).toEqual(["src-a"]);
    expect(ai.tokensUsed()).toBe(1200);
    expect(ai.costUsd()).toBeCloseTo((1000 * 4 + 200 * 20) / 1e6, 6);
    const p = calls[0] as { model: string; fallbacks: string; system: { text: string }[] };
    expect(p.model).toBe("claude-opus-5-5");
    expect(p.fallbacks).toBe("default");
    expect(p.system[0]?.text).toContain("caste");
  });

  it("drops source ids the model invented, and falls back to the cluster's own items", async () => {
    const { ai } = provider([{ text: JSON.stringify({ title: "Water supply cut in ward 4", summary: "Taps have been dry for a week in the sample ward.", source_ids: ["made-up-1"] }) }]);
    const out = await ai.explainIssue(cluster);
    expect(out.source_ids).toEqual(["src-a", "src-b"]);
    expect(knownIds(["x", "src-a", "src-a"], new Set(["src-a"]))).toEqual(["src-a"]);
  });

  it("retries on invalid JSON, then succeeds", async () => {
    const { ai, calls } = provider([
      { text: "not json at all" },
      { text: JSON.stringify({ title: "Water supply cut in ward 4", summary: "Taps have been dry for a week in the sample ward.", source_ids: ["src-b"] }) },
    ]);
    const out = await ai.explainIssue(cluster);
    expect(out.source_ids).toEqual(["src-b"]);
    expect(calls).toHaveLength(2);
  });

  it("gives up after three bad answers with a clear error", async () => {
    const { ai, calls } = provider([{ text: "{}" }, { text: "{}" }, { stop: "max_tokens", text: "{" }]);
    await expect(ai.explainIssue(cluster)).rejects.toThrow(/failed its checks 3 times/);
    expect(calls).toHaveLength(3);
  });

  it("retries a classification that skipped an item", async () => {
    const items = ["i1", "i2"].map((id) => ({ id, title: "t", text: "x", language: "hi", type: "news" }));
    const one = { id: "i1", topic: "prices", sentiment_party: 0.2, sentiment_govt: -3 };
    const two = { ...one, id: "i2" };
    const { ai, calls } = provider([{ text: JSON.stringify({ items: [one] }) }, { text: JSON.stringify({ items: [one, two, { ...one, id: "extra" }] }) }]);
    const out = await ai.classifyItems(items, null);
    expect(calls).toHaveLength(2);
    expect(out.map((r) => r.id)).toEqual(["i1", "i2"]);
    expect(out[0]?.sentiment_govt).toBe(-1); // clamped into range
  });

  it("throws AIRefusalError on a refusal, without retrying", async () => {
    const { ai, calls } = provider([{ stop: "refusal", category: "general_harms" }]);
    await expect(ai.explainIssue(cluster)).rejects.toBeInstanceOf(AIRefusalError);
    expect(calls).toHaveLength(1);
  });

  it("stops at the token budget before calling again", async () => {
    const { ai, calls } = provider([{ text: "bad" }, { text: "bad" }], { budgetTokens: 1000 });
    await expect(ai.explainIssue(cluster)).rejects.toBeInstanceOf(BudgetExceededError);
    expect(calls).toHaveLength(1);
  });

  it("needs every language and channel for message drafts", async () => {
    const input: MessageInput = {
      issue: { id: "iss-1", title: "Water", summary: "Taps dry.", topic: "water", source_ids: ["src-a"] },
      seat: null,
      languages: [{ code: "hi", name: "Hindi" }],
      partyLabel: "Our Party",
    };
    const d = (channel: string) => ({ language: "hi", channel, text: "नमूना संदेश", source_ids: ["nope"] });
    const { ai, calls } = provider([
      { text: JSON.stringify({ drafts: [d("speech_points"), d("whatsapp_text")] }) },
      { text: JSON.stringify({ drafts: [d("speech_points"), d("whatsapp_text"), d("script"), { ...d("script"), language: "fr" }] }) },
    ]);
    const out = await ai.draftMessages(input);
    expect(calls).toHaveLength(2);
    expect(out).toHaveLength(3);
    expect(out.every((m) => m.source_ids[0] === "src-a")).toBe(true);
  });

  it("keeps brief lines but strips unknown sources (approval then blocks them)", async () => {
    const input: BriefInput = { state: "UP", partyLabel: "Our Party", seat: null, issues: [], booths: [{ number: 1, name: "B1", topic: null, text: "x", source_id: "fr-1" }], forecasts: [] };
    const { ai } = provider([{ text: JSON.stringify({ lines: [{ section: "top_issue", text: "Visit booth 1 today.", source_ids: ["fr-1", "ghost"] }, { section: "watch", text: "  ", source_ids: [] }] }) }]);
    const out = await ai.draftBrief(input);
    expect(out.lines).toEqual([{ section: "top_issue", text: "Visit booth 1 today.", language: "en", source_ids: ["fr-1"] }]);
  });

  it("keeps forecasts inside the 3 to 5 day window only", async () => {
    const input: ForecastInput = {
      today: "2026-12-10",
      events: [
        { id: "ev-near", seat_id: "seat-1", title: "Exam", topic: "jobs_exams", days_ahead: 4, note: null, source_ids: ["s1"] },
        { id: "ev-far", seat_id: "seat-1", title: "Fair", topic: "prices", days_ahead: 9, note: null, source_ids: ["s2"] },
      ],
      rising: [],
    };
    const f = (event_id: string | null) => ({ title: "Likely talk", topic: "jobs_exams", seat_id: "seat-x", event_id, horizon_days: 7, likelihood: 1.4, reason: "Sample", source_ids: ["s1", "s9"] });
    const { ai } = provider([{ text: JSON.stringify({ forecasts: [f("ev-near"), f("ev-far"), f(null)] }) }]);
    const out = await ai.forecast(input);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ event_id: "ev-near", seat_id: "seat-1", horizon_days: 4, likelihood: 1, source_ids: ["s1"] });
    expect(out[1]).toMatchObject({ event_id: null, seat_id: null, horizon_days: 5 });
  });

  it("reports no cost when the answering model has no known price", async () => {
    const { ai } = provider([{ model: "some-other-model", text: JSON.stringify({ title: "Water supply cut", summary: "Taps have been dry for a week.", source_ids: ["src-a"] }) }]);
    await ai.explainIssue(cluster);
    expect(ai.costUsd()).toBeNull();
  });
});

describe("pricing", () => {
  it("prices cache writes at 1.25x input and cache reads at their own rate", () => {
    expect(estimateCostUsd("claude-opus-5-5", { input: 1e6, output: 1e6, cacheRead: 1e6, cacheWrite: 1e6 })).toBeCloseTo(4 + 20 + 0.2 + 5, 4);
    expect(estimateCostUsd("unknown", { input: 1, output: 1, cacheRead: 0, cacheWrite: 0 })).toBeNull();
  });
});

describe("prompt files", () => {
  it.each(PROMPT_NAMES)("%s has a version and carries the shared rules", (name) => {
    const p = loadPrompt(name);
    expect(p.version).toMatch(new RegExp(`^${name}-v\\d+$`));
    expect(p.system).not.toContain("{{rules}}");
    expect(p.system.toLowerCase()).toContain("religion");
  });
});

describe("provider choice", () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it("uses the mock in demo mode even with a key", () => {
    process.env.DEMO_MODE = "true";
    process.env.ANTHROPIC_API_KEY = "sk-test-not-real";
    expect(realAiEnabled()).toBe(false);
    expect(getAI().name).toBe("mock");
  });

  it("uses the mock with no key", () => {
    process.env.DEMO_MODE = "false";
    delete process.env.ANTHROPIC_API_KEY;
    expect(getAI().name).toBe("mock");
  });

  it("uses Claude only with demo mode off and a key", () => {
    process.env.DEMO_MODE = "false";
    process.env.ANTHROPIC_API_KEY = "sk-test-not-real";
    process.env.ANTHROPIC_MODEL = "claude-opus-5-5";
    const ai = getAI({ budgetTokens: 500 });
    expect(ai.name).toBe("claude");
    expect(ai.model).toBe("claude-opus-5-5");
  });
});
