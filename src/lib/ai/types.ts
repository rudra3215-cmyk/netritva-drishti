import { z } from "zod";
import { TOPICS, type Topic } from "@/lib/campaign";

/**
 * One interface, two providers (BRIEF.md section 2). Every output is checked
 * with these Zod schemas, whichever provider made it.
 */

export type SourceItem = {
  id: string;
  title: string;
  text: string;
  language: string;
  type: string;
};

export type SeatRef = { id: string; number: number; name: string } | null;

export const classifiedItemSchema = z.object({
  id: z.string(),
  topic: z.enum(TOPICS),
  sentiment_party: z.number().min(-1).max(1),
  sentiment_govt: z.number().min(-1).max(1),
});
export type ClassifiedItem = z.infer<typeof classifiedItemSchema>;

export type IssueCluster = {
  seat: SeatRef;
  topic: Topic;
  trend: "rising" | "steady" | "falling";
  seatsReporting: number;
  items: { id: string; title: string; text: string; type: string; outlet: string | null }[];
};

export const issueSummarySchema = z.object({
  title: z.string().min(5).max(200),
  summary: z.string().min(10).max(800),
  source_ids: z.array(z.string()).min(1),
});
export type IssueSummary = z.infer<typeof issueSummarySchema>;

export const BRIEF_SECTIONS = ["top_issue", "answer_today", "booths_to_visit", "screens", "watch"] as const;
export type BriefSection = (typeof BRIEF_SECTIONS)[number];

export type BriefInput = {
  state: string;
  partyLabel: string;
  seat: SeatRef;
  issues: {
    id: string;
    topic: Topic;
    title: string;
    summary: string;
    trend: "rising" | "steady" | "falling";
    score: number;
    tonight: number;
    outlets: number;
    source_ids: string[];
  }[];
  booths: { number: number; name: string; topic: string | null; text: string; source_id: string }[];
  forecasts: { title: string; reason: string; horizon_days: number; source_ids: string[] }[];
};

export const briefLineSchema = z.object({
  section: z.enum(BRIEF_SECTIONS),
  text: z.string().min(3).max(600),
  language: z.string(),
  source_ids: z.array(z.string()), // empty is allowed here; rule 3 is enforced at approval
});
export const briefDraftSchema = z.object({ lines: z.array(briefLineSchema).min(1) });
export type BriefDraft = z.infer<typeof briefDraftSchema>;

export type ForecastInput = {
  today: string;
  events: { id: string; seat_id: string | null; title: string; topic: Topic; days_ahead: number; note: string | null; source_ids: string[] }[];
  rising: { issue_id: string; seat_id: string | null; title: string; topic: Topic; score: number; source_ids: string[] }[];
};

export const forecastItemSchema = z.object({
  title: z.string(),
  topic: z.enum(TOPICS),
  seat_id: z.string().nullable(),
  event_id: z.string().nullable(),
  horizon_days: z.number().int().min(3).max(5),
  likelihood: z.number().min(0).max(1),
  reason: z.string(),
  source_ids: z.array(z.string()),
});
export type ForecastItem = z.infer<typeof forecastItemSchema>;

export type MessageInput = {
  issue: { id: string; title: string; summary: string; topic: Topic; source_ids: string[] };
  seat: SeatRef;
  languages: { code: string; name: string }[];
  partyLabel: string;
};

export const messageDraftSchema = z.object({
  language: z.string(),
  channel: z.enum(["speech_points", "whatsapp_text", "script"]),
  text: z.string().min(3),
  source_ids: z.array(z.string()).min(1),
});
export type MessageDraft = z.infer<typeof messageDraftSchema>;

export type AiTask = "classify" | "explain" | "brief" | "messages" | "forecast";

/** Stored with every AI output (BRIEF.md section 2). */
export type AiMeta = {
  model: string;
  prompt_version: string;
  input_hash: string;
  created_at: string;
  ai_drafted: true;
};

export interface DrishtiAI {
  readonly name: "mock" | "claude";
  readonly model: string;
  classifyItems(items: SourceItem[], seat: SeatRef): Promise<ClassifiedItem[]>;
  explainIssue(issue: IssueCluster): Promise<IssueSummary>;
  draftBrief(input: BriefInput): Promise<BriefDraft>;
  draftMessages(input: MessageInput): Promise<MessageDraft[]>;
  forecast(input: ForecastInput): Promise<ForecastItem[]>;
  /** Version of the prompt behind one kind of output, stored with it. */
  promptVersion(kind: AiTask): string;
  /** Tokens used so far by this instance (0 for the mock). */
  tokensUsed(): number;
  /** Estimated US dollars so far (0 for the mock, null if the model has no known price). */
  costUsd(): number | null;
}
