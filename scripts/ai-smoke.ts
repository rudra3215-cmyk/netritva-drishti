/**
 * One small real call to check the Claude setup, outside any pipeline run.
 *   pnpm ai:smoke
 * Needs DEMO_MODE=false and ANTHROPIC_API_KEY in .env. Uses made-up sample
 * text, prints the parsed answer, the tokens and the estimated cost.
 */
import "dotenv/config";
import { ClaudeProvider } from "../src/lib/ai/claude/provider";
import { realAiEnabled } from "../src/lib/ai";

async function main() {
  if (!realAiEnabled()) {
    console.log("Real AI is off (DEMO_MODE=true or no ANTHROPIC_API_KEY), so nothing was called.");
    return;
  }
  const ai = new ClaudeProvider({ budgetTokens: 50_000 });
  const out = await ai.explainIssue({
    seat: { id: "sample-seat", number: 0, name: "Sample Seat (made up)" },
    topic: "water",
    trend: "rising",
    seatsReporting: 1,
    items: [
      { id: "sample-1", title: "SAMPLE: taps dry for a week", text: "SAMPLE TEXT. Residents of a made-up ward say the taps have been dry for a week.", type: "field_report", outlet: null },
      { id: "sample-2", title: "SAMPLE: tanker comes late", text: "SAMPLE TEXT. The water tanker in the same made-up ward arrives two days late.", type: "news", outlet: "Sample Daily" },
    ],
  });
  console.log(JSON.stringify(out, null, 2));
  const cost = ai.costUsd();
  console.log(`model ${ai.model}, prompt ${ai.promptVersion("explain")}, ${ai.tokensUsed()} tokens, ${cost === null ? "no price known" : `about $${cost.toFixed(4)}`}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
