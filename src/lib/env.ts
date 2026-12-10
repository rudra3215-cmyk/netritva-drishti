/** Central place for environment flags. Demo mode needs zero keys. */
export const DEMO_MODE =
  process.env.DEMO_MODE === "true" || !process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === "";

export const AI_PROVIDER_NAME: "mock" | "claude" =
  process.env.DEMO_MODE === "true" || !process.env.ANTHROPIC_API_KEY ? "mock" : "claude";
