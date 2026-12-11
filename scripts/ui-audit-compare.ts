/**
 * Builds docs/ui-audit/index.html: each screen before (Phase 1) and after
 * (Phase 6) the redesign, side by side. Run after `pnpm ui:shots docs/ui-audit/after`.
 */
import { readFileSync, writeFileSync } from "node:fs";

type Shot = { role: string; view: string; route: string; landed: string; file: string };
const load = (dir: string) => (JSON.parse(readFileSync(`docs/ui-audit/${dir}/manifest.json`, "utf8")) as { shots: Shot[] }).shots;
// Brief ids change with every seed, so they are left out of the match.
const key = (s: Shot) => `${s.role}|${s.view}|${s.route.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ":id")}`;

const before = new Map(load("before").map((s) => [key(s), s]));
const rows = load("after").map((a) => ({ a, b: before.get(key(a)) }));
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const roles = [...new Set(rows.map((r) => r.a.role))];

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Netritva Drishti: before and after the redesign</title>
<style>
body{margin:0;font:15px/1.5 system-ui,sans-serif;background:#141414;color:#ececec}
header{position:sticky;top:0;z-index:1;background:#141414ee;padding:16px 24px;border-bottom:1px solid #333;display:flex;gap:16px;flex-wrap:wrap;align-items:center}
h1{font-size:18px;margin:0 16px 0 0}select{font:inherit;background:#222;color:inherit;border:1px solid #444;border-radius:6px;padding:4px 8px}
main{padding:24px;display:grid;gap:40px}
section h2{font-size:15px;font-weight:600;margin:0 0 8px}section h2 small{color:#aaa;font-weight:400}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.pair.mobile{grid-template-columns:repeat(2,minmax(0,390px))}
figure{margin:0}figcaption{color:#aaa;font-size:13px;margin-bottom:4px}img{width:100%;border:1px solid #333;border-radius:6px;display:block}
.none{color:#888;border:1px dashed #444;border-radius:6px;padding:24px;text-align:center}
</style></head><body>
<header><h1>Before and after</h1>
<label>Role <select id="role">${roles.map((r) => `<option>${r}</option>`).join("")}</select></label>
<label>View <select id="view"><option>dark</option><option>light</option><option>mobile</option></select></label>
<span style="color:#aaa">${rows.length} screens. Before: Phase 1 audit. After: Phase 6.</span></header>
<main>
${rows
  .map(
    ({ a, b }) => `<section data-role="${a.role}" data-view="${a.view}" hidden>
<h2>${esc(a.route)} <small>${a.role}, ${a.view}${a.landed !== a.route ? `, lands on ${esc(a.landed)}` : ""}</small></h2>
<div class="pair ${a.view}">
<figure><figcaption>Before</figcaption>${b ? `<img loading="lazy" src="before/${b.file}" alt="${esc(a.route)} before">` : `<div class="none">No before shot</div>`}</figure>
<figure><figcaption>After</figcaption><img loading="lazy" src="after/${a.file}" alt="${esc(a.route)} after"></figure>
</div></section>`,
  )
  .join("\n")}
</main>
<script>
const role=document.getElementById("role"),view=document.getElementById("view");
function show(){for(const s of document.querySelectorAll("section"))s.hidden=!(s.dataset.role===role.value&&s.dataset.view===view.value)}
role.value="point-person";role.onchange=view.onchange=show;show();
</script></body></html>
`;
writeFileSync("docs/ui-audit/index.html", html);
console.log(`${rows.length} pairs, ${rows.filter((r) => !r.b).length} without a before shot`);
