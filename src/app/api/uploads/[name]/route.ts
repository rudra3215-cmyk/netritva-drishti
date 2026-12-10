import { currentUser } from "@/lib/auth/session";
import { readUpload } from "@/lib/uploads";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const f = await readUpload((await params).name);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.bytes), { headers: { "content-type": f.type, "cache-control": "private, max-age=86400" } });
}
