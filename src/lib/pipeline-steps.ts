export const PIPELINE_STEPS = [
  { key: "ingest", label: "Ingest", time: "20:00", human: false },
  { key: "classify", label: "Classify", time: "20:30", human: false },
  { key: "cluster_rank", label: "Rank", time: "21:30", human: false },
  { key: "forecast", label: "Forecast", time: "22:00", human: false },
  { key: "draft", label: "Draft", time: "23:00", human: false },
  { key: "review", label: "Analyst check", time: "02:00", human: true },
  { key: "approve", label: "Approve", time: "06:30", human: true },
  { key: "send", label: "Send", time: "07:00", human: false },
] as const;
export type PipelineStepKey = (typeof PIPELINE_STEPS)[number]["key"];
