"use server";

import { deleteAllPhotos } from "../storage";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearFailedLogins, loginBlocked, recordFailedLogin, requireUser } from "../auth";
import { one, q, tx } from "../db";
import { num, str } from "../forms";
import { setSetting, WIPE_PHRASE } from "../settings";
import { hashRecoveryCode, newRecoveryCodes, newSecret, verifyCode } from "../totp";

// ---------- start fresh: delete all business data ----------

/** Tables kept by "Start fresh": the login, sessions, settings and the editable lists. Everything else is business data. */
const KEEP_TABLES = ["app_user", "user_session", "app_setting", "list_option", "product_category", "tag", "schema_migrations"];


/**
 * Deletes every customer, supplier, product, request, quote, order, payment and conversation, and restarts the record codes at 0001.
 * Protected three ways: the owner's password, the typed phrase, and (if two-step sign-in is on) a 6-digit code.
 * Wrong passwords count toward the same 5-tries-then-wait-15-minutes lock as sign-in.
 */
export async function startFresh(fd: FormData) {
  const user = await requireUser();
  const key = `wipe:${user.id}`;
  const fail = (m: string): never => redirect(`/settings?wipe_error=${encodeURIComponent(m)}#start-fresh`);
  if (loginBlocked(key)) fail("Too many wrong passwords. Wait 15 minutes and try again.");
  if ((str(fd, "phrase", 40) ?? "") !== WIPE_PHRASE) fail(`Please type ${WIPE_PHRASE} exactly, in capital letters.`);
  const u = await one("select password_hash, totp_enabled, totp_secret from app_user where id = $1", [user.id]);
  const ok = u ? await bcrypt.compare(str(fd, "password", 200) ?? "", u.password_hash) : false;
  if (!ok) {
    recordFailedLogin(key);
    fail("That password is wrong. Nothing was deleted.");
  }
  if (u!.totp_enabled && verifyCode(u!.totp_secret, str(fd, "code", 12) ?? "") == null) {
    recordFailedLogin(key);
    fail("That 6-digit code didn't work. Nothing was deleted.");
  }
  clearFailedLogins(key);
  const tables = (await q("select tablename from pg_tables where schemaname = 'public'")).map((r) => r.tablename as string).filter((t) => !KEEP_TABLES.includes(t));
  const seqs = (await q("select sequencename from pg_sequences where schemaname = 'public' and sequencename like '%_code_seq'")).map((r) => r.sequencename as string);
  await tx(async (run) => {
    if (tables.length) await run(`truncate table ${tables.map((t) => `"${t}"`).join(", ")} cascade`);
    for (const s of seqs) await run(`alter sequence "${s}" restart with 1`);
    await run("delete from app_setting where key = 'samples'");
  });
  // The photo files themselves live in file storage, not the database.
  await deleteAllPhotos().catch((e) => console.error("start fresh: deleting photo files failed", e));
  revalidatePath("/", "layout");
  redirect("/settings?fresh=1");
}

export async function setSimpleMode(fd: FormData) {
  await requireUser();
  await setSetting("simple_mode", fd.get("simple") === "1");
  revalidatePath("/", "layout");
  redirect("/settings?saved=1");
}

export async function saveScoreBands(fd: FormData) {
  await requireUser();
  const b1 = num(fd, "b1", { min: 1 });
  const b2 = num(fd, "b2", { min: 1 });
  const b3 = num(fd, "b3", { min: 1 });
  if (b1 == null || b2 == null || b3 == null) redirect("/settings?error=Please+fill+in+all+three+amounts.");
  if (!(b1 < b2 && b2 < b3)) redirect("/settings?error=Each+amount+must+be+bigger+than+the+one+before+it.");
  await setSetting("score_bands", { b1, b2, b3 });
  revalidatePath("/", "layout");
  redirect("/settings?saved=1");
}

/** Step 1: create a secret (not active until a correct code confirms it). */
export async function startTwoStep() {
  const u = await requireUser();
  const row = await one("select totp_enabled from app_user where id = $1", [u.id]);
  if (!row?.totp_enabled) await q("update app_user set totp_secret = $2 where id = $1", [u.id, newSecret()]);
  redirect("/settings/two-step");
}

export type CodesState = { error?: string; codes?: string[] } | undefined;

/** Step 2: confirm with a code from the app → turn on, and show backup codes once. */
export async function confirmTwoStep(_prev: CodesState, fd: FormData): Promise<CodesState> {
  const u = await requireUser();
  const row = await one("select totp_secret, totp_enabled from app_user where id = $1", [u.id]);
  if (!row?.totp_secret) return { error: "Please start again." };
  const step = verifyCode(row.totp_secret, str(fd, "code", 12) ?? "");
  if (step == null) return { error: "That code didn't work. Type the newest 6-digit code from your app." };
  const codes = newRecoveryCodes();
  await q("update app_user set totp_enabled = true, totp_last_step = $2, recovery_codes = $3 where id = $1", [u.id, step, JSON.stringify(codes.map(hashRecoveryCode))]);
  return { codes };
}

export async function newBackupCodes(_prev: CodesState, fd: FormData): Promise<CodesState> {
  const u = await requireUser();
  const row = await one("select totp_secret, totp_enabled from app_user where id = $1", [u.id]);
  if (!row?.totp_enabled) return { error: "Two-step sign-in is off." };
  if (verifyCode(row.totp_secret, str(fd, "code", 12) ?? "") == null) return { error: "That code didn't work." };
  const codes = newRecoveryCodes();
  await q("update app_user set recovery_codes = $2 where id = $1", [u.id, JSON.stringify(codes.map(hashRecoveryCode))]);
  return { codes };
}

export async function turnOffTwoStep(_prev: CodesState, fd: FormData): Promise<CodesState> {
  const u = await requireUser();
  const row = await one("select totp_secret, totp_enabled from app_user where id = $1", [u.id]);
  if (!row?.totp_enabled) redirect("/settings");
  if (verifyCode(row.totp_secret, str(fd, "code", 12) ?? "") == null) return { error: "That code didn't work." };
  await q("update app_user set totp_enabled = false, totp_secret = null, recovery_codes = '[]', totp_last_step = null where id = $1", [u.id]);
  redirect("/settings?off=1");
}
