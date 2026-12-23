"use client";

import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { useAuth } from "@/hooks/useAuth";
import { usePredictions } from "@/hooks/usePredictions";
import { niceName } from "@/lib/diseases";
import { fmtDate } from "@/lib/experiments";
import { getImage } from "@/lib/imageStore";
import { markPrediction, removePrediction, type SavedPrediction } from "@/lib/predictions";

function bandLabel(c: number): string {
  if (c >= 0.9) return "High";
  if (c >= 0.7) return "Moderate";
  if (c >= 0.5) return "Low";
  return "Very low";
}

export function HistoryContent() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { predictions, loading, error } = usePredictions();

  // Local, editable copy so marking right/wrong updates the view without a refetch.
  const [items, setItems] = useState<SavedPrediction[]>([]);
  useEffect(() => setItems(predictions), [predictions]);

  // Load each image from this browser's IndexedDB and turn it into a preview URL.
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    const made: string[] = [];
    (async () => {
      for (const p of predictions) {
        const blob = await getImage(p.id);
        if (cancelled) break;
        if (blob) {
          const url = URL.createObjectURL(blob);
          made.push(url);
          setUrls((prev) => (prev[p.id] ? prev : { ...prev, [p.id]: url }));
        }
      }
    })();
    return () => {
      cancelled = true;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [predictions]);

  const marked = useMemo(() => items.filter((p) => p.correct !== null), [items]);
  const correctCount = useMemo(() => marked.filter((p) => p.correct === true).length, [marked]);
  const accuracy = marked.length ? correctCount / marked.length : null;
  const avgConfidence = items.length ? items.reduce((s, p) => s + p.confidence, 0) / items.length : null;

  async function mark(id: string, correct: boolean) {
    if (!uid) return;
    const prev = items;
    setItems((cur) => cur.map((p) => (p.id === id ? { ...p, correct } : p))); // optimistic
    try {
      await markPrediction(uid, id, correct);
    } catch {
      setItems(prev); // roll back on failure
    }
  }

  async function remove(id: string) {
    if (!uid) return;
    const prev = items;
    setItems((cur) => cur.filter((p) => p.id !== id)); // optimistic
    try {
      await removePrediction(uid, id);
      setUrls(({ [id]: gone, ...rest }) => {
        if (gone) URL.revokeObjectURL(gone);
        return rest;
      });
    } catch {
      setItems(prev);
    }
  }

  if (loading) return <p role="status" className="text-muted">Loading your diagnoses…</p>;
  if (error) {
    return <p role="alert" className="rounded-md bg-warning-soft p-3 text-sm text-warning">Could not load your diagnoses. Check your connection and that the Firestore rules are published.</p>;
  }
  if (items.length === 0) {
    return <EmptyState title="No diagnoses yet" message="Diagnose a leaf on the Disease diagnosis page and it will appear here, with the photo you used and the model's confidence." />;
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="hist-stats">
        <h2 id="hist-stats" className="sr-only">Summary</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Diagnoses saved" value={`${items.length}${items.length >= 50 ? "+" : ""}`} />
          <StatCard label="Average confidence" value={avgConfidence === null ? null : `${(avgConfidence * 100).toFixed(1)}%`} />
          <StatCard label="Your accuracy (marked)" value={accuracy === null ? null : `${(accuracy * 100).toFixed(0)}% · ${correctCount}/${marked.length}`} />
        </div>
        <p className="mt-2 text-xs text-muted">
          &ldquo;Your accuracy&rdquo; counts only diagnoses you have marked right or wrong below. Confidence is what the model
          reported. Photos are kept only in this browser, so they will not appear on another device.
        </p>
      </section>

      <ul className="space-y-3">
        {items.map((p) => (
          <li key={p.id} className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-md border border-border bg-primary-soft">
              {urls[p.id] ? (
                // eslint-disable-next-line @next/next/no-img-element -- local blob URL; next/image cannot optimise it
                <img src={urls[p.id]} alt={`Leaf diagnosed as ${niceName(p.label)}`} className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-muted">No photo on this device</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-medium">{niceName(p.label)}</p>
              <p className="text-sm text-muted">
                {(p.confidence * 100).toFixed(1)}% · {bandLabel(p.confidence)} · {fmtDate(p.createdAt)}
              </p>
              {p.correct !== null && (
                <p className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${p.correct ? "bg-primary-soft text-primary" : "bg-warning-soft text-warning"}`}>
                  You marked this {p.correct ? "correct" : "wrong"}
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => mark(p.id, true)}
                aria-pressed={p.correct === true}
                className={`rounded-md border px-3 py-1.5 text-sm ${p.correct === true ? "border-primary bg-primary text-background" : "border-border hover:bg-primary-soft"}`}
              >
                Correct
              </button>
              <button
                type="button"
                onClick={() => mark(p.id, false)}
                aria-pressed={p.correct === false}
                className={`rounded-md border px-3 py-1.5 text-sm ${p.correct === false ? "border-warning bg-warning text-background" : "border-border hover:bg-primary-soft"}`}
              >
                Wrong
              </button>
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="rounded-md border border-border px-3 py-1.5 text-sm text-muted hover:bg-warning-soft hover:text-warning"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
