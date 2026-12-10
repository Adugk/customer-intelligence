// Show a photo to a signed-in user. Online storage: a 10-minute private link. Local development: the file itself.
import { getUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { isUuid } from "@/lib/forms";
import { fileUrl, readLocalFile } from "@/lib/storage";

export async function GET(req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  if (!(await getUser())) return new Response("Please sign in.", { status: 401 });
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response("Not found", { status: 404 });
  const p = await one("select storage_key, thumb_key, content_type from photo where id = $1", [id]);
  if (!p) return new Response("Not found", { status: 404 });
  const small = new URL(req.url).searchParams.get("size") === "thumb" && p.thumb_key;
  const key = small ? p.thumb_key : p.storage_key;
  const url = await fileUrl(key);
  if (url) return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, max-age=300" } });
  try {
    const body = await readLocalFile(key);
    return new Response(Buffer.from(body), { headers: { "Content-Type": small ? "image/jpeg" : p.content_type, "Cache-Control": "private, max-age=3600" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
