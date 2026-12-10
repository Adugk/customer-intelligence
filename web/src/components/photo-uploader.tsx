"use client";
// Picks photos (or takes one with the phone camera), shrinks them in the browser, and uploads them.
// Shrinking keeps uploads fast on mobile data and well under the server's size limit:
// full photo up to 1600 px (about 200–400 KB), preview 400 px.

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const FULL = 1600;
const THUMB = 400;

async function shrink(file: File, max: number, quality: number): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const width = Math.round(bmp.width * scale);
  const height = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // transparent PNGs get a white background instead of black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
  if (!blob) throw new Error("shrink failed");
  return { blob, width, height };
}

export function PhotoUploader({ entity, id, compact = false, captionHint }: { entity: string; id: string; compact?: boolean; captionHint?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    let done = 0;
    for (const file of Array.from(files)) {
      setStatus(`Uploading ${done + 1} of ${files.length}…`);
      try {
        const full = await shrink(file, FULL, 0.82);
        const thumb = await shrink(file, THUMB, 0.75);
        const fd = new FormData();
        fd.set("entity_type", entity);
        fd.set("entity_id", id);
        fd.set("caption", caption);
        fd.set("width", String(full.width));
        fd.set("height", String(full.height));
        fd.set("file", full.blob, "photo.jpg");
        fd.set("thumb", thumb.blob, "thumb.jpg");
        const r = await fetch("/api/photos", { method: "POST", body: fd });
        if (!r.ok) {
          const j = await r.json().catch(() => null);
          throw new Error(j?.error ?? "Upload failed. Check your connection and try again.");
        }
        done++;
      } catch (e) {
        const msg = e instanceof Error && e.message !== "shrink failed" && !/decode|source image|InvalidState/i.test(e.message) ? e.message : "";
        setError(msg || `Couldn't read “${file.name}”. Try a JPG or PNG photo, or take a screenshot of it.`);
        break;
      }
    }
    setBusy(false);
    setStatus(done ? `${done} photo${done === 1 ? "" : "s"} added.` : null);
    setCaption("");
    if (input.current) input.current.value = "";
    if (done) router.refresh();
  }

  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      <div className="flex flex-wrap items-center gap-2">
        {!compact && (
          <input
            className="inp max-w-xs flex-1"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={captionHint ?? "What is it? (optional)"}
            maxLength={200}
            aria-label="Photo caption"
          />
        )}
        <label className={`${compact ? "btn-ghost px-3 py-1.5 text-xs" : "btn-primary"} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? "Uploading…" : compact ? "+ Photo" : "+ Add photos"}
          <input ref={input} type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files)} />
        </label>
      </div>
      {status && !error && <p className="text-xs text-muted">{status}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
