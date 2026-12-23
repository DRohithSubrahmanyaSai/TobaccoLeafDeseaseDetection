"use client";

import { contributorShares, totalContributedImages } from "@/lib/contributors";

// Shows each team member's share of the training images, as a count, a percentage and a bar.
// The numbers come from web/lib/contributors.ts — edit that file to set the real split.
export function ContributionCard() {
  const rows = contributorShares();
  const total = totalContributedImages();
  if (rows.length === 0 || total === 0) return null;

  const max = Math.max(...rows.map((r) => r.share));

  return (
    <section aria-labelledby="contrib" className="rounded-lg border border-border bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="contrib" className="text-lg font-semibold">Dataset contribution by member</h2>
        <span className="text-sm text-muted">{total.toLocaleString()} images in total</span>
      </div>

      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.name}>
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="font-medium">
                {r.name}
                {r.role && <span className="ml-2 text-xs font-normal text-muted">{r.role}</span>}
              </span>
              <span className="shrink-0 tabular-nums text-muted">
                {r.images.toLocaleString()} images · {(r.share * 100).toFixed(1)}%
              </span>
            </div>
            <span className="mt-1 block h-2 w-full overflow-hidden rounded-full bg-primary-soft" aria-hidden>
              <span className="block h-full rounded-full bg-primary" style={{ width: `${max > 0 ? (r.share / max) * 100 : 0}%` }} />
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-xs text-muted">
        Images collected and labelled by the team, then used to train the model. In the federated setup each member&apos;s
        share maps to a client that trains on its own images.
      </p>
    </section>
  );
}
