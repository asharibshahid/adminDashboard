import { NextResponse } from "next/server";

import { getSupabaseServer } from "@/lib/supabaseServer";

type OrderStatus = "pending" | "confirmed" | "cancelled";
type OrderRecord = {
  id: string;
  restaurant_id: string;
  customer_name: string | null;
  customer_phone: string | null;
  order_items: unknown;
  total_amount: number;
  order_status: OrderStatus;
  created_at: string;
  address_text: string | null;
  notified_status: string | null;
  notified_at: string | null;
  forwarded_to_admin: boolean | null;
  forwarded_at: string | null;
  short_id: number;
};

export async function GET(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const restaurantId = searchParams.get("restaurantId");

  if (!restaurantId) {
    return NextResponse.json({ error: "restaurantId is required" }, { status: 400 });
  }

  const supabase = getSupabaseServer();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, short_id, restaurant_id, customer_name, customer_phone, order_items, total_amount, order_status, created_at, address_text, notified_status, notified_at, forwarded_to_admin, forwarded_at"
    )
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data as OrderRecord[] });
}
