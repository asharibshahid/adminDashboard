"use client";

import { useEffect, useState } from "react";

const PKT_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const extractPart = (parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPart["type"]) =>
  parts.find((part) => part.type === type)?.value ?? "";

type OrderStatus = "pending" | "confirmed" | "cancelled";

type OrderActionData = {
  order_status?: OrderStatus | null;
  notified_status?: string | null;
  forwarded_to_admin?: boolean | null;
};

type OrderHighlightData = OrderActionData & {
  created_at?: string | null;
};

export const formatOrderCreatedAt = (timestamp: string): string => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  const parts = PKT_FORMATTER.formatToParts(date);
  const day = extractPart(parts, "day");
  const month = extractPart(parts, "month");
  const year = extractPart(parts, "year");
  const hour = extractPart(parts, "hour");
  const minute = extractPart(parts, "minute");
  const dayPeriod = extractPart(parts, "dayPeriod");
  const minutePart = minute || "00";
  const timePart = hour ? `${hour}:${minutePart}` : minutePart;
  return `${day} ${month} ${year}, ${timePart}${dayPeriod ? ` ${dayPeriod}` : ""}`;
};

export const getTimeAgo = (timestamp: string, referenceMs = Date.now()): string => {
  const created = new Date(timestamp).getTime();
  if (Number.isNaN(created)) {
    return "-";
  }
  const deltaSeconds = Math.max(0, Math.floor((referenceMs - created) / 1000));
  if (deltaSeconds < 60) {
    return "just now";
  }
  if (deltaSeconds < 3600) {
    return `${Math.floor(deltaSeconds / 60)}m ago`;
  }
  if (deltaSeconds < 86400) {
    return `${Math.floor(deltaSeconds / 3600)}h ago`;
  }
  return `${Math.floor(deltaSeconds / 86400)}d ago`;
};

export const hasActionTaken = (order: OrderActionData): boolean => {
  const hasStatusAction = order.order_status != null && order.order_status !== "pending";
  const hasNotified = order.notified_status != null;
  const hasForwarded = Boolean(order.forwarded_to_admin);
  return hasStatusAction || hasNotified || hasForwarded;
};

export const isNewOrder = (order: OrderHighlightData, referenceMs: number): boolean => {
  if (!order.created_at) {
    return false;
  }
  const created = new Date(order.created_at).getTime();
  if (Number.isNaN(created)) {
    return false;
  }
  const ageMs = referenceMs - created;
  const withinWindow = ageMs >= 0 && ageMs <= 15 * 60 * 1000;
  return withinWindow && !hasActionTaken(order);
};

export const useCurrentTime = (intervalMs = 30000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
};
