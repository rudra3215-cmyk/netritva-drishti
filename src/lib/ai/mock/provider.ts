import { TOPIC_LABELS } from "@/lib/campaign";
import {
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
  type SourceItem,
  type AiTask,
} from "../types";
import { lexiconSentiment, lexiconTopic } from "./lexicon";
import { STORYLINES, type Storyline } from "./storylines";

/**
 * Deterministic stand-in for Claude. Uses a keyword lexicon for topics and
 * the sample storylines for wording. Same input, same output, no network.
 * Every output passes the same Zod schemas the real provider must pass.
 */

const TEXT_INDEX: Map<string, Storyline> = new Map();
for (const s of STORYLINES) {
  for (const h of s.headlines) TEXT_INDEX.set(h.title, s);
  for (const p of s.posts ?? []) TEXT_INDEX.set(p, s);
  for (const f of s.field ?? []) TEXT_INDEX.set(f, s);
}

/** The sample storyline most of these titles come from, if any. */
export function storyFor(titles: string[]): Storyline | null {
  const votes = new Map<string, number>();
  for (const t of titles) {
    const s = TEXT_INDEX.get(t);
    if (s) votes.set(s.key, (votes.get(s.key) ?? 0) + 1);
  }
  const top = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  return top ? STORYLINES.find((s) => s.key === top[0])! : null;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export class MockProvider implements DrishtiAI {
  readonly name = "mock" as const;
  readonly model = "mock-v1";

  async classifyItems(items: SourceItem[]): Promise<ClassifiedItem[]> {
    return items.map((i) =>
      classifiedItemSchema.parse({
        id: i.id,
        topic: lexiconTopic(`${i.title}. ${i.text}`).topic,
        sentiment_party: 0,
        sentiment_govt: lexiconSentiment(`${i.title}. ${i.text}`),
      }),
    );
  }

  async explainIssue(c: IssueCluster): Promise<IssueSummary> {
    const story = storyFor(c.items.map((i) => i.title));
    const label = TOPIC_LABELS[c.topic].en;
    const outlets = new Set(c.items.map((i) => i.outlet ?? i.type)).size;
    let title: string;
    let summary: string;
    if (story && (story.topic === c.topic)) {
      title = !c.seat && story.seat ? `${label} · ${story.title}` : story.title;
      summary = story.summary;
      if (!c.seat && c.seatsReporting > 1) summary += ` Reported in ${c.seatsReporting} live seats.`;
    } else {
      const first = c.items[0]?.title ?? label;
      title = first.length > 120 ? `${first.slice(0, 117)}…` : first;
      summary = `${plural(c.items.length, "item")} on ${label.toLowerCase()} from ${plural(outlets, "source")}. Latest: "${first}".`;
    }
    return issueSummarySchema.parse({ title, summary, source_ids: c.items.slice(0, 3).map((i) => i.id) });
  }

  async draftBrief(input: BriefInput): Promise<BriefDraft> {
    const lines: BriefDraft["lines"] = [];
    const where = input.seat ? input.seat.name : input.state;
    const top = input.issues.slice(0, input.seat ? 2 : 5);
    for (const i of top) {
      const trend = i.trend === "rising" ? "Rising" : i.trend === "falling" ? "Falling" : "Steady";
      lines.push({
        section: "top_issue",
        language: "en",
        text: `${i.title}. ${trend}: ${plural(i.tonight, "item")} last night from ${plural(i.outlets, "source")}.`,
        source_ids: i.source_ids.slice(0, 3),
      });
    }
    const lead = input.issues[0];
    if (lead) {
      const story = STORYLINES.find((s) => lead.title.endsWith(s.title));
      lines.push({
        section: "answer_today",
        language: "en",
        text: story ? story.answer : `Acknowledge the ${TOPIC_LABELS[lead.topic].en.toLowerCase()} issue in ${where} and say what the team will do today.`,
        source_ids: lead.source_ids.slice(0, 2),
      });
    }
    for (const b of input.booths.slice(0, 3)) {
      lines.push({
        section: "booths_to_visit",
        language: "en",
        text: `Booth ${b.number} (${b.name}): field report${b.topic ? ` on ${TOPIC_LABELS[b.topic as keyof typeof TOPIC_LABELS]?.en.toLowerCase() ?? b.topic}` : ""}. Visit and confirm.`,
        source_ids: [b.source_id],
      });
    }
    // Forecasts from the calendar may have no news behind them yet. They are drafted
    // anyway with no source, so the analyst must find one or delete the line (rule 3).
    for (const f of input.forecasts.slice(0, 2)) {
      lines.push({
        section: "watch",
        language: "en",
        text: `In ${f.horizon_days} days: ${f.title}. ${f.reason.replace(/^Scheduled in \d+ days\.\s*/, "")}`.trim(),
        source_ids: f.source_ids.slice(0, 3),
      });
    }
    if (!lines.length) {
      lines.push({ section: "watch", language: "en", text: `No new signals for ${where} last night.`, source_ids: [] });
    }
    return briefDraftSchema.parse({ lines });
  }

  async draftMessages(input: MessageInput): Promise<MessageDraft[]> {
    // Hindi is drafted in Hindi. The mock cannot write Awadhi, Garhwali and the other
    // local languages, so it says so plainly and hands a native writer the Hindi base.
    const story = STORYLINES.find((st) => input.issue.title.endsWith(st.title));
    const headline = story?.title_hi ?? input.issue.title;
    const place = input.seat ? input.seat.name : "प्रदेश";
    const src = input.issue.source_ids.slice(0, 2);
    const base: Record<MessageDraft["channel"], string> = {
      speech_points: [
        `• ${headline}।`,
        `• ${place} के लोगों की यह शिकायत जायज़ है। हम सुन रहे हैं।`,
        "• हमारी टीम आज ही मौके पर जाएगी और ज़िम्मेदार अधिकारियों से मिलेगी।",
        "• समाधान की तारीख सबके सामने रखेंगे और उस पर जवाब देंगे।",
      ].join("\n"),
      whatsapp_text: `${headline}। ${input.partyLabel} की टीम आज मौके पर रहेगी। अपनी समस्या अपने बूथ प्रमुख को बताएं, हम हर शिकायत दर्ज करेंगे।`,
      script: [
        "30 सेकंड की फिल्म",
        `दृश्य 1 (0 से 8 सेकंड): ${place} की असली जगह। लोग अपनी बात कहते हैं। पर्दे पर लिखा: "${headline}"`,
        "दृश्य 2 (8 से 22 सेकंड): हमारी टीम लोगों के बीच। शिकायतें लिखी जा रही हैं। आवाज़: \"हम सुन रहे हैं, और हम जवाब देंगे।\"",
        `दृश्य 3 (22 से 30 सेकंड): ${input.partyLabel} का संदेश और बूथ हेल्पलाइन। कोई चेहरा या नाम असली व्यक्ति का नहीं।`,
      ].join("\n"),
    };
    const out: MessageDraft[] = [];
    for (const l of input.languages) {
      for (const channel of ["speech_points", "whatsapp_text", "script"] as const) {
        const text = l.code === "hi" ? base[channel] : `[${l.name}: needs a native writer. Hindi base below.]\n${base[channel]}`;
        out.push(messageDraftSchema.parse({ language: l.code, channel, text, source_ids: src }));
      }
    }
    return out;
  }

  async forecast(input: ForecastInput): Promise<ForecastItem[]> {
    const out: ForecastItem[] = [];
    for (const e of input.events) {
      if (e.days_ahead < 3 || e.days_ahead > 5) continue;
      out.push({
        title: e.title,
        topic: e.topic,
        seat_id: e.seat_id,
        event_id: e.id,
        horizon_days: e.days_ahead,
        likelihood: e.source_ids.length ? 0.8 : 0.65,
        reason: `Scheduled in ${e.days_ahead} days.${e.note ? ` ${e.note}.` : ""}`,
        source_ids: e.source_ids,
      });
    }
    for (const r of input.rising) {
      out.push({
        title: `${r.title} (likely to keep growing)`,
        topic: r.topic,
        seat_id: r.seat_id,
        event_id: null,
        horizon_days: 3,
        likelihood: Math.round(Math.min(0.9, 0.5 + r.score / 2) * 100) / 100,
        reason: "Coverage is above its 3 night average and still climbing.",
        source_ids: r.source_ids.slice(0, 3),
      });
    }
    return out.map((f) => forecastItemSchema.parse(f));
  }

  promptVersion(kind: AiTask) {
    return `mock-${kind}-v1`;
  }
  tokensUsed() {
    return 0;
  }
  costUsd() {
    return 0;
  }
}
