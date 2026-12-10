"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../auth";
import { one, q } from "../db";
import { str, uuid } from "../forms";
import { deleteFiles } from "../storage";

export async function deletePhoto(fd: FormData) {
  await requireUser();
  const id = uuid(fd, "id");
  if (!id) return;
  const p = await one("select storage_key, thumb_key from photo where id = $1", [id]);
  if (!p) return;
  await q("delete from photo where id = $1", [id]);
  await deleteFiles([p.storage_key, p.thumb_key]).catch((e) => console.error("photo delete failed", e));
  revalidatePath(str(fd, "path", 300) ?? "/", "page");
}

