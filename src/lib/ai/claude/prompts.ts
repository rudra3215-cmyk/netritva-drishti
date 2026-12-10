import { readFileSync } from "fs";
import path from "path";

/**
 * Prompt files live in src/lib/ai/prompts as Markdown, so a person can read
 * and change them without touching code. Each starts with a version line in
 * front matter; that version is stored with every output it produces.
 */

import type { AiTask } from "../types";

export const PROMPT_NAMES: readonly AiTask[] = ["classify", "explain", "brief", "messages", "forecast"];
export type PromptName = AiTask;

export type Prompt = { name: PromptName; version: string; system: string };

export function promptDir(): string {
  return process.env.PROMPT_DIR ?? path.join(process.cwd(), "src/lib/ai/prompts");
}

const cache = new Map<PromptName, Prompt>();

export function parsePrompt(name: PromptName, raw: string, rules: string): Prompt {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Prompt ${name} has no front matter`);
  const version = m[1]!.match(/^version:\s*(\S+)\s*$/m)?.[1];
  if (!version) throw new Error(`Prompt ${name} has no version`);
  const body = m[2]!.trim();
  if (!body.includes("{{rules}}")) throw new Error(`Prompt ${name} must include {{rules}}`);
  return { name, version, system: body.replace("{{rules}}", rules.trim()) };
}

export function loadPrompt(name: PromptName): Prompt {
  const hit = cache.get(name);
  if (hit) return hit;
  const dir = promptDir();
  const rules = readFileSync(path.join(dir, "_rules.md"), "utf8");
  const p = parsePrompt(name, readFileSync(path.join(dir, `${name}.md`), "utf8"), rules);
  cache.set(name, p);
  return p;
}
