"use client";
// Gives forms that run in the browser the same owner-edited choices the server uses.
// Rendered at the top of the app layout, so it runs before any form below it.
import { applyCustomOptions, type CustomOption } from "@/lib/options";

export function CustomOptionsSync({ rows }: { rows: CustomOption[] }) {
  applyCustomOptions(rows);
  return null;
}
