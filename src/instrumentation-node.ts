import { ensureWorkers } from "@/lib/pipeline/run";

await ensureWorkers().catch((e) => console.error(JSON.stringify({ msg: "pipeline workers did not start", error: String(e) })));
