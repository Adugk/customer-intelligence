// Photo gallery + uploader for one record. Tap a photo to open it full size in a new tab.
import { ConfirmButton } from "@/components/confirm-button";
import { Card } from "@/components/ui";
import { PhotoUploader } from "@/components/photo-uploader";
import { deletePhoto } from "@/lib/actions/photos";
import { fmtDate } from "@/lib/format";
import { photosOf, type Photo, type PhotoEntity } from "@/lib/photos";
import { storageReady } from "@/lib/storage";

function Thumbs({ photos, path, small = false }: { photos: Photo[]; path: string; small?: boolean }) {
  return (
    <ul className={`grid gap-2 ${small ? "grid-cols-4 sm:grid-cols-6" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6"}`}>
      {photos.map((p) => (
        <li key={p.id} className="group relative">
          <a href={`/api/photos/${p.id}`} target="_blank" rel="noopener" className="block overflow-hidden rounded-lg border border-line bg-surface-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- private, signed photo links; no image optimiser */}
            <img src={`/api/photos/${p.id}?size=thumb`} alt={p.caption ?? "Photo"} loading="lazy" className="aspect-square w-full object-cover" />
          </a>
          {!small && (
            <p className="mt-1 truncate text-xs text-muted" title={p.caption ?? undefined}>
              {p.caption || fmtDate(p.created_at)}
            </p>
          )}
          <form action={deletePhoto} className="absolute top-1 right-1">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="path" value={path} />
            <ConfirmButton
              message="Delete this photo? It can't be brought back."
              className="rounded-full bg-black/60 px-2 py-0.5 text-xs text-white opacity-80 hover:bg-red-600 hover:opacity-100"
              label="Delete this photo"
            >
              ✕
            </ConfirmButton>
          </form>
        </li>
      ))}
    </ul>
  );
}

function NotSetUp() {
  return <p className="text-sm text-muted">Photo storage isn&apos;t connected yet. Add the Backblaze settings in Vercel to start adding photos.</p>;
}

/** A card with every photo of one record and an "Add photos" button. */
export async function PhotoSection({ entity, id, path, title = "Photos", hint, captionHint }: { entity: PhotoEntity; id: string; path: string; title?: string; hint?: string; captionHint?: string }) {
  const photos = await photosOf(entity, id);
  return (
    <Card title={`${title}${photos.length ? ` (${photos.length})` : ""}`}>
      {hint && <p className="mb-3 text-sm text-muted">{hint}</p>}
      {photos.length > 0 && (
        <div className="mb-3">
          <Thumbs photos={photos} path={path} />
        </div>
      )}
      {storageReady() ? <PhotoUploader entity={entity} id={id} captionHint={captionHint} /> : <NotSetUp />}
    </Card>
  );
}

/** Small strip for lists (e.g. each product on the products page). Photos are loaded by the page with photosFor. */
export function PhotoStrip({ entity, id, path, photos }: { entity: PhotoEntity; id: string; path: string; photos: Photo[] }) {
  return (
    <div className="space-y-2">
      {photos.length > 0 && <Thumbs photos={photos} path={path} small />}
      {storageReady() && <PhotoUploader entity={entity} id={id} compact />}
    </div>
  );
}
