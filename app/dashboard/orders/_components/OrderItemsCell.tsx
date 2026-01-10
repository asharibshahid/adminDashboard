"use client";

import { useMemo, useState } from "react";

type RawItem = {
  name?: string | null;
  qty?: number | null;
};

const normalizeItems = (orderItems: unknown): RawItem[] => {
  if (Array.isArray(orderItems)) {
    return orderItems as RawItem[];
  }
  if (orderItems && typeof orderItems === "object") {
    const maybe = orderItems as { items?: unknown };
    if (Array.isArray(maybe.items)) {
      return maybe.items as RawItem[];
    }
  }
  return [];
};

type OrderItemsCellProps = {
  items: unknown;
};

const OrderItemsCell = ({ items }: OrderItemsCellProps) => {
  const [open, setOpen] = useState(false);
  const normalized = useMemo(() => normalizeItems(items), [items]);
  const preview = normalized.slice(0, 2);
  const remaining = normalized.length - preview.length;

  if (normalized.length === 0) {
    return <span className="text-xs text-zinc-500">No items</span>;
  }

  return (
    <div className="relative max-w-[220px] text-xs text-zinc-200">
      <div className="space-y-1">
        {preview.map((item, idx) => (
          <div key={`${item.name ?? "item"}-${idx}`} className="truncate">
            <span className="font-semibold text-zinc-100">{item.name ?? "Unnamed"}</span>
            <span className="text-zinc-400"> x {item.qty ?? 1}</span>
          </div>
        ))}
      </div>
      {remaining > 0 ? (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="mt-2 inline-flex items-center rounded-full border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 transition hover:border-zinc-500"
        >
          {open ? "Hide" : `+${remaining} more`}
        </button>
      ) : null}

      {open ? (
        <div className="absolute left-0 top-full z-10 mt-2 w-64 rounded-2xl border border-zinc-800 bg-zinc-950 p-3 shadow-2xl">
          <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">All items</p>
          <div className="mt-2 space-y-1">
            {normalized.map((item, idx) => (
              <div key={`${item.name ?? "item-full"}-${idx}`} className="text-xs">
                <span className="font-semibold text-zinc-100">{item.name ?? "Unnamed"}</span>
                <span className="text-zinc-400"> x {item.qty ?? 1}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default OrderItemsCell;
