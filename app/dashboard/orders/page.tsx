"use client";

import { useMemo, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { RefreshCw, Search, Trash2 } from "lucide-react";

import CreatedAtCell from "./_components/CreatedAtCell";
import OrderItemsCell from "./_components/OrderItemsCell";
import { isNewOrder, useCurrentTime } from "./_utils/orderTime";

type OrderStatus = "pending" | "confirmed" | "cancelled";

type Order = {
  id: string;
  restaurant_id: string;
  customer_name: string | null;
  customer_phone: string | null;
  order_items: unknown;
  address_text: string | null;
  total_amount: number;
  order_status: OrderStatus;
  created_at: string;
  notified_status: string | null;
  notified_at: string | null;
  forwarded_to_admin: boolean | null;
  forwarded_at: string | null;
  short_id: number;
};

const statusBadge: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-rose-100 text-rose-700",
};

const statusOptions: OrderStatus[] = ["pending", "confirmed", "cancelled"];

const fetchOrders = async (restaurantId: string): Promise<Order[]> => {
  const res = await fetch(`/api/orders?restaurantId=${encodeURIComponent(restaurantId)}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to fetch orders");
  return json.data ?? [];
};

const formatAmount = (value: number): string => {
  if (!Number.isFinite(value)) return "0";
  const fixed = value.toFixed(2);
  return fixed.endsWith(".00") ? String(Math.trunc(value)) : fixed;
};

const OrdersDashboardContent = () => {
  const queryClient = useQueryClient();
  const [restaurantId, setRestaurantId] = useState<string>("");
  const [activeRestaurantId, setActiveRestaurantId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const currentTime = useCurrentTime();

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["orders", activeRestaurantId],
    queryFn: () => fetchOrders(activeRestaurantId),
    enabled: Boolean(activeRestaurantId),
  });

  const orders = data ?? [];

  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((o) => o.order_status === "pending").length,
      confirmed: orders.filter((o) => o.order_status === "confirmed").length,
      cancelled: orders.filter((o) => o.order_status === "cancelled").length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const term = searchTerm.trim();
    if (!term) return orders;
    return orders.filter((order) => {
      const shortIdString = String(order.short_id ?? "");
      return shortIdString.includes(term);
    });
  }, [orders, searchTerm]);

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update order");
      return json.data;
    },
    onMutate: async ({ id, status }) => {
      setUpdatingId(id);
      await queryClient.cancelQueries({ queryKey: ["orders", activeRestaurantId] });
      const previous = queryClient.getQueryData<Order[]>(["orders", activeRestaurantId]);
      queryClient.setQueryData<Order[]>(["orders", activeRestaurantId], (current) =>
        (current ?? []).map((order) =>
          order.id === id ? { ...order, order_status: status } : order
        )
      );
      return { previous };
    },
    onError: (_err, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["orders", activeRestaurantId], context.previous);
      }
    },
    onSettled: () => {
      setUpdatingId(null);
      queryClient.invalidateQueries({ queryKey: ["orders", activeRestaurantId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete order");
      return json;
    },
    onMutate: async ({ id }) => {
      setDeletingId(id);
      await queryClient.cancelQueries({ queryKey: ["orders", activeRestaurantId] });
      const previous = queryClient.getQueryData<Order[]>(["orders", activeRestaurantId]);
      queryClient.setQueryData<Order[]>(["orders", activeRestaurantId], (current) =>
        (current ?? []).filter((order) => order.id !== id)
      );
      return { previous };
    },
    onError: (_err, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["orders", activeRestaurantId], context.previous);
      }
    },
    onSettled: () => {
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["orders", activeRestaurantId] });
    },
  });

  const handleFetch = () => {
    if (!restaurantId) return;
    setActiveRestaurantId(restaurantId);
  };

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-10 text-zinc-100 sm:px-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-amber-300">Admin Console</p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
              Orders Dashboard
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Pull orders by restaurant id, update statuses instantly, and remove invalid entries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3 shadow-lg">
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2">
              <Search className="h-4 w-4 text-zinc-500" />
              <input
                value={restaurantId}
                onChange={(e) => setRestaurantId(e.target.value)}
                placeholder="Enter restaurant_id"
                className="w-64 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
              />
            </div>
            <button
              onClick={handleFetch}
              disabled={!restaurantId}
              className="h-10 rounded-xl bg-amber-400 px-4 text-sm font-semibold text-zinc-900 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-300"
            >
              Fetch Orders
            </button>
                <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2">
                  <Search className="h-4 w-4 text-zinc-500" />
                  <input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search short ID"
                    className="w-48 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
                  />
                </div>
            <button
              onClick={() => refetch()}
              disabled={!activeRestaurantId || isFetching}
              className="flex h-10 items-center gap-2 rounded-xl border border-zinc-700 px-3 text-sm text-zinc-200 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:text-zinc-500"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">Total</p>
            <p className="mt-3 text-3xl font-semibold text-white">{stats.total}</p>
            <p className="mt-2 text-xs text-zinc-500">All orders</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-amber-300">Pending</p>
            <p className="mt-3 text-3xl font-semibold text-amber-200">{stats.pending}</p>
            <p className="mt-2 text-xs text-zinc-500">Awaiting action</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-emerald-300">Confirmed</p>
            <p className="mt-3 text-3xl font-semibold text-emerald-200">{stats.confirmed}</p>
            <p className="mt-2 text-xs text-zinc-500">Ready to deliver</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-rose-300">Cancelled</p>
            <p className="mt-3 text-3xl font-semibold text-rose-200">{stats.cancelled}</p>
            <p className="mt-2 text-xs text-zinc-500">Closed orders</p>
          </div>
        </div>

        {isError ? (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {(error as Error).message}
          </div>
        ) : null}

        <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/80 shadow-xl">
          <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
            <div>
              <p className="text-sm font-semibold text-white">Orders</p>
              <p className="text-xs text-zinc-500">
                {activeRestaurantId ? `Restaurant: ${activeRestaurantId}` : "Enter a restaurant id"}
              </p>
            </div>
            <span className="text-xs text-zinc-500">
              {isFetching ? "Syncing..." : `${filteredOrders.length} results`}
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-4 p-6">
              {[...Array(5)].map((_, i) => (
                <div
                  key={`skeleton-${i}`}
                  className="h-12 w-full animate-pulse rounded-2xl bg-zinc-800/70"
                />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-lg font-semibold text-white">No orders yet</p>
              <p className="mt-2 text-sm text-zinc-500">
                Fetch orders with a valid restaurant id to populate the table.
              </p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-lg font-semibold text-white">No matching orders</p>
              <p className="mt-2 text-sm text-zinc-500">Try a different order id search.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-zinc-950 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-6 py-4">Order ID</th>
                    <th className="px-6 py-4">Customer Name</th>
                    <th className="px-6 py-4">Phone</th>
                    <th className="px-6 py-4">Created (PKT)</th>
                    <th className="px-6 py-4">Items</th>
                    <th className="px-6 py-4">Address</th>
                    <th className="px-6 py-4">Total</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {filteredOrders.map((order) => {
                    const isRowNew = isNewOrder(order, currentTime);
                    const rowClasses = `transition hover:bg-zinc-900 ${isRowNew ? "border-l-4 border-emerald-400/60 bg-emerald-500/5" : ""}`;
                    return (
                    <tr key={order.id} className={rowClasses}>
                      <td className="px-6 py-4 font-semibold text-white">{order.short_id ?? "-"}</td>
                        <td className="px-6 py-4 text-zinc-200">{order.customer_name ?? "-"}</td>
                        <td className="px-6 py-4 text-zinc-400">{order.customer_phone ?? "-"}</td>
                        <td className="px-6 py-4">
                          <CreatedAtCell createdAt={order.created_at} currentTime={currentTime} isNew={isRowNew} />
                        </td>
                        <td className="px-6 py-4">
                          <OrderItemsCell items={order.order_items} />
                        </td>
                        <td className="px-6 py-4 text-zinc-400">
                          <span
                            className="block max-w-[220px] truncate text-xs text-zinc-300"
                            title={order.address_text ?? ""}
                          >
                            {order.address_text ?? "-"}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-white">
                          {formatAmount(order.total_amount)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadge[order.order_status]}`}
                            >
                              {order.order_status}
                            </span>
                            <select
                              value={order.order_status}
                              onChange={(e) =>
                                updateStatusMutation.mutate({
                                  id: order.id,
                                  status: e.target.value as OrderStatus,
                                })
                              }
                              disabled={updatingId === order.id}
                              className="h-9 rounded-full border border-zinc-700 bg-zinc-950 px-3 text-xs text-zinc-200 outline-none focus:border-amber-400 disabled:cursor-not-allowed"
                            >
                              {statusOptions.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => setConfirmDeleteId(order.id)}
                            disabled={deletingId === order.id}
                            className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:border-rose-400 hover:text-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {confirmDeleteId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-950 p-6 text-zinc-100 shadow-2xl">
            <h3 className="text-lg font-semibold text-white">Delete order?</h3>
            <p className="mt-2 text-sm text-zinc-400">
              This action cannot be undone. The order will be removed permanently.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:border-zinc-500"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteMutation.mutate({ id: confirmDeleteId });
                  setConfirmDeleteId(null);
                }}
                className="rounded-full bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-400"
              >
                Confirm delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

const OrdersDashboard = () => {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <OrdersDashboardContent />
    </QueryClientProvider>
  );
};

export default OrdersDashboard;


