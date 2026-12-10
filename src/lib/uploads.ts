import "server-only";
import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

/** Local file store for the prototype (field photos, proof of play). Production would use object storage. */
const DIR = path.resolve(process.env.UPLOAD_DIR || ".uploads");
const MAX_BYTES = 2_500_000;

export class UploadError extends Error {}

/** Saves a JPEG or PNG data URL and returns the URL that serves it. */
export async function saveDataUrl(dataUrl: string, kind: "field" | "proof"): Promise<string> {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new UploadError("Only JPEG, PNG or WebP photos can be attached.");
  const bytes = Buffer.from(m[2]!, "base64");
  if (bytes.length > MAX_BYTES) throw new UploadError("That photo is too large (2.5 MB at most).");
  const ext = m[1] === "jpeg" ? "jpg" : m[1]!;
  const name = `${kind}-${randomUUID()}.${ext}`;
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), bytes);
  return `/api/uploads/${name}`;
}

export async function readUpload(name: string): Promise<{ bytes: Buffer; type: string } | null> {
  if (!/^(field|proof)-[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) return null;
  try {
    const bytes = await readFile(path.join(DIR, name));
    const ext = name.split(".").pop()!;
    return { bytes, type: ext === "jpg" ? "image/jpeg" : `image/${ext}` };
  } catch {
    return null;
  }
}
