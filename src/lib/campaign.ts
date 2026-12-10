import { z } from "zod";
import up from "@config/campaigns/up-2027.json";
import uk from "@config/campaigns/uk-2027.json";

/**
 * Campaign config: one engine, many states. Every state-specific number lives
 * in config/campaigns/*.json and is validated here at load time.
 */
export const TOPICS = [
  "jobs_exams",
  "prices",
  "farmers_crops",
  "water",
  "roads",
  "electricity",
  "health",
  "schools",
  "law_order",
  "womens_safety",
  "migration",
  "voter_roll",
  "local_works",
  "govt_schemes",
  "environment_land",
  "tourism_pilgrimage",
  "other",
] as const;
export type Topic = (typeof TOPICS)[number];

export const TOPIC_LABELS: Record<Topic, { en: string; hi: string }> = {
  jobs_exams: { en: "Jobs and recruitment exams", hi: "नौकरी और भर्ती परीक्षा" },
  prices: { en: "Prices", hi: "महंगाई" },
  farmers_crops: { en: "Farmers and crops", hi: "किसान और फसल" },
  water: { en: "Water", hi: "पानी" },
  roads: { en: "Roads", hi: "सड़क" },
  electricity: { en: "Electricity", hi: "बिजली" },
  health: { en: "Health", hi: "स्वास्थ्य" },
  schools: { en: "Schools", hi: "स्कूल" },
  law_order: { en: "Law and order", hi: "कानून व्यवस्था" },
  womens_safety: { en: "Women's safety", hi: "महिला सुरक्षा" },
  migration: { en: "Migration", hi: "पलायन" },
  voter_roll: { en: "Voter roll", hi: "मतदाता सूची" },
  local_works: { en: "Local development works", hi: "स्थानीय विकास कार्य" },
  govt_schemes: { en: "Government schemes", hi: "सरकारी योजनाएं" },
  environment_land: { en: "Environment and land rights", hi: "पर्यावरण और भूमि अधिकार" },
  tourism_pilgrimage: { en: "Tourism and pilgrimage", hi: "पर्यटन और तीर्थ" },
  other: { en: "Other", hi: "अन्य" },
};

const waveSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  seats: z.literal("named").optional(),
  rule: z.string().optional(),
  count: z.number().int().optional(),
  live_by_day: z.number().int(),
});

export const campaignConfigSchema = z.object({
  id: z.string().regex(/^[a-z]{2}-\d{4}$/),
  state: z.string(),
  state_hi: z.string(),
  party_label: z.string(),
  seats_total: z.number().int().positive(),
  majority: z.number().int().positive(),
  war_room_city: z.string(),
  timezone: z.string(),
  languages: z.array(z.string()).min(1),
  language_names: z.record(z.string(), z.string()),
  spend_limit_inr: z.number().int().positive(),
  mcmc_lead_days: z.number().int().min(0),
  film_target_per_seat: z.number().int().positive(),
  brief_send_time: z.string().regex(/^\d{2}:\d{2}$/),
  approval_cutoff: z.string().regex(/^\d{2}:\d{2}$/),
  go_ahead_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  seed_seat_numbers: z.array(z.number().int()),
  regions_label: z.string(),
  waves: z.array(waveSchema).min(1),
  topics: z.array(z.enum(TOPICS)).min(1),
});
export type CampaignConfig = z.infer<typeof campaignConfigSchema>;

export const CAMPAIGNS: Record<string, CampaignConfig> = Object.fromEntries(
  [up, uk].map((raw) => {
    const c = campaignConfigSchema.parse(raw);
    return [c.id, c];
  }),
);

export const DEFAULT_CAMPAIGN_ID = "up-2027";
export const CAMPAIGN_COOKIE = "drishti_campaign";

export function getCampaignConfig(id: string | undefined | null): CampaignConfig {
  return CAMPAIGNS[id ?? ""] ?? CAMPAIGNS[DEFAULT_CAMPAIGN_ID]!;
}

export function listCampaigns(): CampaignConfig[] {
  return Object.values(CAMPAIGNS);
}
