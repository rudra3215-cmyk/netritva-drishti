/** Start the pipeline workers when the Node server boots, so queued runs move without a page visit. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation-node");
  }
}
