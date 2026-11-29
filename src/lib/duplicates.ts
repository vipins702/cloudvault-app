import type { Photo } from '@/types/storage';

export interface DuplicateGroup {
  hash: string;
  /** Oldest first; index 0 is the suggested copy to keep. */
  photos: Photo[];
}

async function sha256Hex(url: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Exact-duplicate finder. Files can only be identical if they have the same byte size, so only files
 * sharing a size with another are downloaded and hashed (SHA-256); everything else is skipped.
 */
export async function findExactDuplicates(
  photos: Photo[],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ groups: DuplicateGroup[]; failed: number }> {
  const bySize = new Map<number, Photo[]>();
  for (const p of photos) {
    if (!p.src || !p.size) continue;
    const list = bySize.get(p.size);
    if (list) list.push(p); else bySize.set(p.size, [p]);
  }
  const candidates = [...bySize.values()].filter(l => l.length > 1).flat();

  const hashes = new Map<string, Photo[]>();
  let done = 0;
  let failed = 0;
  let next = 0;
  const worker = async () => {
    while (next < candidates.length && !signal?.aborted) {
      const photo = candidates[next++];
      try {
        const h = await sha256Hex(photo.src, signal);
        const key = `${photo.size}:${h}`;
        const list = hashes.get(key);
        if (list) list.push(photo); else hashes.set(key, [photo]);
      } catch {
        failed++;
      }
      onProgress?.(++done, candidates.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));

  const groups: DuplicateGroup[] = [];
  for (const [hash, list] of hashes) {
    if (list.length < 2) continue;
    list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    groups.push({ hash, photos: list });
  }
  groups.sort((a, b) => b.photos[0].size * (b.photos.length - 1) - a.photos[0].size * (a.photos.length - 1));
  return { groups, failed };
}
