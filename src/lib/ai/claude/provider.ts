import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { TOPICS } from "@/lib/campaign";
import {
  BRIEF_SECTIONS,
  briefDraftSchema,
  classifiedItemSchema,
  forecastItemSchema,
  issueSummarySchema,
  messageDraftSchema,
  type BriefDraft,
  type BriefInput,
  type ClassifiedItem,
  type DrishtiAI,
  type ForecastInput,
  type ForecastItem,
  type IssueCluster,
  type IssueSummary,
  type MessageDraft,
  type MessageInput,
  type SeatRef,
  type SourceItem,
} from "../types";
import { loadPrompt, type PromptName } from "./prompts";
import { emptyUsage, estimateCostUsd, totalTokens, type Usage } from "./pricing";

/**
 * The real provider (BRIEF.md section 2). One request per task, with:
 * - the prompt file as a cached system prompt and the input as JSON;
 * - structured output from a plain "wire" schema, then the strict Zod schemas
 *   in ../types on top, so a bad answer never reaches the database;
 * - source ids checked against the input: an id the model made up is dropped;
 * - retries with backoff on output that fails the checks (the SDK already
 *   retries rate limits and server errors);
 * - a token budget per nightly run: past it, calls stop with a clear error.
 */

export const DEFAULT_MODEL = "claude-opus-5-5";

type Effort = "low" | "medium" | "high";
type CreateParams = Parameters<Anthropic["beta"]["messages"]["stream"]>[0];
/** The part of the SDK client this provider uses; tests pass a fake. */
export type ClaudeClient = { beta: { messages: { stream: (p: CreateParams) => { finalMessage: () => Promise<Anthropic.Beta.BetaMessage> } } } };

export class BudgetExceededError extends Error {
  constructor(used: number, budget: number) {
    super(`Tonight's AI token budget is used up (${used.toLocaleString("en-IN")} of ${budget.toLocaleString("en-IN")} tokens). The rest needs an analyst.`);
    this.name = "BudgetExceededError";
  }
}
export class AIRefusalError extends Error {
  constructor(category: string | null | undefined) {
    super(`The model declined this request${category ? ` (${category})` : ""}. It needs an analyst.`);
    this.name = "AIRefusalError";
  }
}
class BadOutput extends Error {}

// ---------- wire schemas: plain shapes for structured output ----------
const wireClassify = z.object({
  items: z.array(z.object({ id: z.string(), topic: z.enum(TOPICS), sentiment_party: z.number(), sentiment_govt: z.number() })),
});
const wireExplain = z.object({ title: z.string(), summary: z.string(), source_ids: z.array(z.string()) });
const wireBrief = z.object({
  lines: z.array(z.object({ section: z.enum(BRIEF_SECTIONS), text: z.string(), source_ids: z.array(z.string()) })),
});
const CHANNELS = ["speech_points", "whatsapp_text", "script"] as const;
const wireMessages = z.object({
  drafts: z.array(z.object({ language: z.string(), channel: z.enum(CHANNELS), text: z.string(), source_ids: z.array(z.string()) })),
});
const wireForecast = z.object({
  forecasts: z.array(
    z.object({
      title: z.string(),
      topic: z.enum(TOPICS),
      seat_id: z.string().nullable(),
      event_id: z.string().nullable(),
      horizon_days: z.number(),
      likelihood: z.number(),
      reason: z.string(),
      source_ids: z.array(z.string()),
    }),
  ),
});

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
/** Keeps only ids that were in the input, in order, without repeats. */
export function knownIds(ids: string[], allowed: Set<string>): string[] {
  return [...new Set(ids.filter((id) => allowed.has(id)))];
}

const CLASSIFY_BATCH = 25;

export class ClaudeProvider implements DrishtiAI {
  readonly name = "claude" as const;
  readonly model: string;
  private readonly client: ClaudeClient;
  private readonly budget: number;
  private readonly maxAttempts: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly used: Usage = emptyUsage();
  private cost = 0;
  private unpriced = false;

  constructor(opts: { model?: string; budgetTokens?: number; client?: ClaudeClient; maxAttempts?: number; sleep?: (ms: number) => Promise<void> } = {}) {
    this.model = opts.model || process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
    this.client = opts.client ?? (new Anthropic({ maxRetries: 3 }) as unknown as ClaudeClient);
    this.budget = opts.budgetTokens ?? Number(process.env.AI_TOKEN_BUDGET_PER_RUN ?? 2_000_000);
    this.maxAttempts = opts.maxAttempts ?? 3;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  promptVersion(kind: PromptName): string {
    return loadPrompt(kind).version;
  }
  tokensUsed() {
    return totalTokens(this.used);
  }
  usage(): Usage {
    return { ...this.used };
  }
  /** Estimated US dollars so far; null if a model answered that has no price in the table. */
  costUsd(): number | null {
    return this.unpriced ? null : Math.round(this.cost * 10_000) / 10_000;
  }

  /** One task: ask, check, retry on bad output. `check` throws BadOutput or a ZodError to ask again. */
  private async ask<W, T>(kind: PromptName, input: unknown, wire: z.ZodType<W>, check: (w: W) => T, opts: { maxTokens: number; effort: Effort }): Promise<T> {
    const prompt = loadPrompt(kind);
    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      if (this.tokensUsed() >= this.budget) throw new BudgetExceededError(this.tokensUsed(), this.budget);
      const res = await this.client.beta.messages
        .stream({
          model: this.model,
          max_tokens: opts.maxTokens,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: [{ type: "text", text: prompt.system, cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: `Input (JSON):\n${JSON.stringify(input)}` }],
          output_config: { effort: opts.effort, format: zodOutputFormat(wire) },
        })
        .finalMessage();
      this.record(res);
      if (res.stop_reason === "refusal") throw new AIRefusalError(res.stop_details?.category);
      try {
        if (res.stop_reason === "max_tokens") throw new BadOutput("The answer was cut off.");
        const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
        return check(wire.parse(JSON.parse(text)));
      } catch (e) {
        if (!(e instanceof BadOutput || e instanceof z.ZodError || e instanceof SyntaxError)) throw e;
        lastError = e;
        if (attempt < this.maxAttempts) await this.sleep(500 * 2 ** (attempt - 1));
      }
    }
    throw new Error(`The model's ${kind} answer failed its checks ${this.maxAttempts} times: ${lastError instanceof Error ? lastError.message.slice(0, 200) : lastError}`);
  }

  private record(res: Anthropic.Beta.BetaMessage) {
    const u: Usage = {
      input: res.usage.input_tokens ?? 0,
      output: res.usage.output_tokens ?? 0,
      cacheRead: res.usage.cache_read_input_tokens ?? 0,
      cacheWrite: res.usage.cache_creation_input_tokens ?? 0,
    };
    this.used.input += u.input;
    this.used.output += u.output;
    this.used.cacheRead += u.cacheRead;
    this.used.cacheWrite += u.cacheWrite;
    // Priced by the model that actually answered (a fallback may have served it).
    const c = estimateCostUsd(res.model ?? this.model, u);
    if (c === null) this.unpriced = true;
    else this.cost += c;
  }

  async classifyItems(items: SourceItem[], seat: SeatRef): Promise<ClassifiedItem[]> {
    const out: ClassifiedItem[] = [];
    for (let i = 0; i < items.length; i += CLASSIFY_BATCH) {
      const batch = items.slice(i, i + CLASSIFY_BATCH);
      const want = new Set(batch.map((b) => b.id));
      const input = { seat, topics: TOPICS, items: batch.map((b) => ({ id: b.id, title: b.title, text: b.text.slice(0, 1500), language: b.language, type: b.type })) };
      const got = await this.ask("classify", input, wireClassify, (w) => {
        const rows = w.items.filter((r) => want.has(r.id));
        const ids = new Set(rows.map((r) => r.id));
        if (ids.size !== want.size) throw new BadOutput(`Classified ${ids.size} of ${want.size} items.`);
        const seen = new Set<string>();
        return rows
          .filter((r) => !seen.has(r.id) && seen.add(r.id))
          .map((r) => classifiedItemSchema.parse({ ...r, sentiment_party: clamp(r.sentiment_party, -1, 1), sentiment_govt: clamp(r.sentiment_govt, -1, 1) }));
      }, { maxTokens: 16000, effort: "low" });
      out.push(...got);
    }
    return out;
  }

  async explainIssue(c: IssueCluster): Promise<IssueSummary> {
    const allowed = new Set(c.items.map((i) => i.id));
    const input = { ...c, items: c.items.map((i) => ({ ...i, text: i.text.slice(0, 1500) })) };
    return this.ask("explain", input, wireExplain, (w) => {
      const ids = knownIds(w.source_ids, allowed);
      return issueSummarySchema.parse({
        title: w.title.trim().slice(0, 200),
        summary: w.summary.trim().slice(0, 800),
        // The cluster's own items are this issue's sources, so they stand in if the model cites none of them.
        source_ids: ids.length ? ids : c.items.slice(0, 3).map((i) => i.id),
      });
    }, { maxTokens: 8000, effort: "low" });
  }

  async draftBrief(input: BriefInput): Promise<BriefDraft> {
    const allowed = new Set([...input.issues.flatMap((i) => i.source_ids), ...input.booths.map((b) => b.source_id), ...input.forecasts.flatMap((f) => f.source_ids)]);
    return this.ask("brief", input, wireBrief, (w) => {
      const lines = w.lines
        .filter((l) => l.text.trim().length >= 3)
        .map((l) => ({ section: l.section, text: l.text.trim().slice(0, 600), language: "en", source_ids: knownIds(l.source_ids, allowed) }));
      if (!lines.length) throw new BadOutput("No brief lines.");
      return briefDraftSchema.parse({ lines });
    }, { maxTokens: 16000, effort: "medium" });
  }

  async draftMessages(input: MessageInput): Promise<MessageDraft[]> {
    const allowed = new Set(input.issue.source_ids);
    const langs = new Set(input.languages.map((l) => l.code));
    return this.ask("messages", input, wireMessages, (w) => {
      const seen = new Set<string>();
      const out: MessageDraft[] = [];
      for (const d of w.drafts) {
        const key = `${d.language}|${d.channel}`;
        if (!langs.has(d.language) || seen.has(key) || d.text.trim().length < 3) continue;
        seen.add(key);
        const ids = knownIds(d.source_ids, allowed);
        // A message is about this issue, so the issue's own sources stand in if it cites none of them.
        out.push(messageDraftSchema.parse({ language: d.language, channel: d.channel, text: d.text.trim(), source_ids: ids.length ? ids : input.issue.source_ids.slice(0, 2) }));
      }
      const missing = langs.size * CHANNELS.length - out.length;
      if (missing > 0) throw new BadOutput(`${missing} of ${langs.size * CHANNELS.length} drafts missing.`);
      return out;
    }, { maxTokens: 32000, effort: "medium" });
  }

  async forecast(input: ForecastInput): Promise<ForecastItem[]> {
    const events = new Map(input.events.map((e) => [e.id, e]));
    const seats = new Set([...input.events.map((e) => e.seat_id), ...input.rising.map((r) => r.seat_id)].filter((s): s is string => !!s));
    const allowed = new Set([...input.events.flatMap((e) => e.source_ids), ...input.rising.flatMap((r) => r.source_ids)]);
    return this.ask("forecast", input, wireForecast, (w) =>
      w.forecasts.flatMap((f) => {
        const ev = f.event_id ? events.get(f.event_id) : undefined;
        if (ev && (ev.days_ahead < 3 || ev.days_ahead > 5)) return []; // outside the 3 to 5 day window
        return [forecastItemSchema.parse({
          title: f.title.trim(),
          topic: f.topic,
          seat_id: f.seat_id && seats.has(f.seat_id) ? f.seat_id : (ev?.seat_id ?? null),
          event_id: ev ? ev.id : null,
          horizon_days: ev ? clamp(ev.days_ahead, 3, 5) : clamp(Math.round(f.horizon_days), 3, 5),
          likelihood: clamp(f.likelihood, 0, 1),
          reason: f.reason.trim(),
          source_ids: knownIds(f.source_ids, allowed),
        })];
      }),
    { maxTokens: 12000, effort: "low" });
  }
}
