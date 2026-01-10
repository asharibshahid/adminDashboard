"use client";

import { formatOrderCreatedAt, getTimeAgo } from "../_utils/orderTime";

type CreatedAtCellProps = {
  createdAt: string;
  currentTime: number;
  isNew: boolean;
};

const CreatedAtCell = ({ createdAt, currentTime, isNew }: CreatedAtCellProps) => {
  const formatted = formatOrderCreatedAt(createdAt);
  const timeAgo = getTimeAgo(createdAt, currentTime);

  return (
    <div className="space-y-0.5">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-white">{formatted}</span>
        {isNew ? (
          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-100">
            NEW
          </span>
        ) : null}
      </div>
      <p className="text-[11px] text-zinc-500">{timeAgo}</p>
    </div>
  );
};

export default CreatedAtCell;
