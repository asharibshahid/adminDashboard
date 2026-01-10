import { NextResponse } from "next/server";

import { getSupabaseServer } from "@/lib/supabaseServer";

type OrderStatus = "pending" | "confirmed" | "cancelled";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { status?: OrderStatus } | null;
  const status = body?.status;

  if (!id) {
    return NextResponse.json({ error: "Order id is required" }, { status: 400 });
  }

  if (!status || !["pending", "confirmed", "cancelled"].includes(status)) {
    return NextResponse.json({ error: "Invalid status value" }, { status: 400 });
  }

  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("orders")
    .update({ order_status: status })
    .eq("id", id)
    .select("id, order_status")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "Order id is required" }, { status: 400 });
  }

  const supabase = getSupabaseServer();
  const { error } = await supabase.from("orders").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
