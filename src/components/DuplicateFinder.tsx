import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Copy, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { thumbUrl } from '@/utils/image';
import { findExactDuplicates, DuplicateGroup } from '@/lib/duplicates';
import type { Photo } from '@/types/storage';

interface Props {
  /** Loads every file for the workspace (not just the folder on screen). */
  loadAll: () => Promise<Photo[]>;
  onClose: () => void;
  /** Called with the copies the user chose to remove; the caller shows the delete confirmation. */
  onDelete: (photos: Photo[]) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DuplicateFinder({ loadAll, onClose, onDelete }: Props) {
  const [phase, setPhase] = useState<'scanning' | 'done' | 'error'>('scanning');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);
  const [failed, setFailed] = useState(0);
  const [error, setError] = useState('');
  // ids chosen for deletion; by default every copy except the oldest in each group
  const [toDelete, setToDelete] = useState<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    abortRef.current = ac;
    (async () => {
      try {
        const all = await loadAll();
        const res = await findExactDuplicates(all.filter(p => p.type === 'image' || p.type === 'video' || p.type === 'other'), (done, total) => setProgress({ done, total }), ac.signal);
        if (ac.signal.aborted) return;
        setGroups(res.groups);
        setFailed(res.failed);
        setToDelete(new Set(res.groups.flatMap(g => g.photos.slice(1).map(p => p.id))));
        setPhase('done');
      } catch (e: any) {
        if (!ac.signal.aborted) { setError(e?.message || 'Scan failed'); setPhase('error'); }
      }
    })();
    return () => ac.abort();
  }, [loadAll]);

  const selected = useMemo(() => groups.flatMap(g => g.photos).filter(p => toDelete.has(p.id)), [groups, toDelete]);
  const savings = selected.reduce((s, p) => s + p.size, 0);

  const toggle = (group: DuplicateGroup, id: string) => {
    setToDelete(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); return next; }
      // never allow deleting every copy in a group
      const remaining = group.photos.filter(p => !next.has(p.id) && p.id !== id);
      if (remaining.length === 0) return prev;
      next.add(id);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col bg-surface-light rounded-2xl border border-white/[0.06] shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center text-brand-400"><Copy className="w-5 h-5" /></div>
            <div>
              <h2 className="text-lg font-bold text-white">Duplicate finder</h2>
              <p className="text-xs text-text-secondary">Finds files with byte-for-byte identical content</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/10"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {phase === 'scanning' && (
            <div className="py-12 flex flex-col items-center gap-3 text-text-secondary">
              <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
              <p className="text-sm">{progress.total ? `Comparing ${progress.done} / ${progress.total} possible matches…` : 'Looking for possible matches…'}</p>
            </div>
          )}
          {phase === 'error' && <p className="py-12 text-center text-red-400 text-sm">{error}</p>}
          {phase === 'done' && groups.length === 0 && (
            <p className="py-12 text-center text-text-secondary text-sm">No exact duplicates found{failed ? ` (${failed} files could not be checked)` : ''}.</p>
          )}
          {phase === 'done' && groups.map(group => (
            <div key={group.hash} className="rounded-xl border border-white/5 bg-surface p-3">
              <p className="text-xs text-text-secondary mb-2">{group.photos.length} identical copies · {formatSize(group.photos[0].size)} each</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {group.photos.map((p, i) => {
                  const marked = toDelete.has(p.id);
                  return (
                    <button key={p.id} onClick={() => toggle(group, p.id)} className={cn('relative aspect-square rounded-lg overflow-hidden border-2 text-left', marked ? 'border-red-500/70' : 'border-emerald-500/60')}>
                      {p.type === 'image' ? <img src={thumbUrl(p.src)} alt={p.name} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-surface-light" />}
                      <span className={cn('absolute top-1 left-1 text-[10px] font-bold px-1.5 py-0.5 rounded', marked ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white')}>{marked ? 'Delete' : i === 0 ? 'Keep (oldest)' : 'Keep'}</span>
                      <span className="absolute bottom-0 inset-x-0 text-[10px] text-white bg-black/60 px-1 truncate">{p.folder}/{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {phase === 'done' && groups.length > 0 && (
          <div className="flex items-center justify-between gap-3 p-4 border-t border-white/5">
            <p className="text-sm text-text-secondary">{selected.length} copies selected · frees {formatSize(savings)}</p>
            <button
              disabled={selected.length === 0}
              onClick={() => onDelete(selected)}
              className="px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 text-sm font-semibold flex items-center gap-2 border border-red-500/20 disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" /> Review & delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
