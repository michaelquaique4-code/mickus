import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AccountOrder } from "./account-types";

/** Orders belonging to the signed-in customer (matched by account or checkout email). */
export const getMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AccountOrder[]> => {
    const { supabase, userId, claims } = context as unknown as {
      supabase: any;
      userId: string;
      claims: { email?: string };
    };
    const email = (claims?.email ?? "").toLowerCase();

    const { data: orders } = await supabase
      .from("orders")
      .select("id, order_number, status, payment_status, total_ghs, address, city, created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    const rows = (orders ?? []) as {
      id: string;
      order_number: string;
      status: string;
      payment_status: string;
      total_ghs: number;
      address: string;
      city: string | null;
      created_at: string;
    }[];
    if (!rows.length) return [];

    // Claim any guest orders placed with this email so they stay linked.
    if (email) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.from("orders").update({ user_id: userId }).is("user_id", null).eq("email", email);
    }

    const { data: items } = await supabase
      .from("order_items")
      .select("order_id, device_name, options_label, quantity, price_at_purchase, image_url")
      .in(
        "order_id",
        rows.map((o) => o.id),
      );

    const byOrder = new Map<string, AccountOrder["items"]>();
    for (const i of (items ?? []) as {
      order_id: string;
      device_name: string;
      options_label: string | null;
      quantity: number;
      price_at_purchase: number;
      image_url: string | null;
    }[]) {
      const list = byOrder.get(i.order_id) ?? [];
      list.push({
        name: i.device_name,
        options: i.options_label,
        quantity: i.quantity,
        price: Number(i.price_at_purchase),
        imageUrl: i.image_url,
      });
      byOrder.set(i.order_id, list);
    }

    return rows.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      paymentStatus: o.payment_status,
      totalGhs: Number(o.total_ghs),
      address: o.address,
      city: o.city,
      createdAt: o.created_at,
      items: byOrder.get(o.id) ?? [],
    }));
  });

/** Public opt-in to product drops and promos. */
export const joinUpdatesList = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        email: z.string().trim().email().max(160),
        phone: z.string().trim().max(30).nullable(),
        fullName: z.string().trim().max(120).nullable(),
        source: z.enum(["signup", "checkout", "footer"]),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.toLowerCase();
    const { data: existing } = await supabaseAdmin
      .from("marketing_subscribers")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      await supabaseAdmin
        .from("marketing_subscribers")
        .update({
          phone: data.phone,
          full_name: data.fullName,
          is_subscribed: true,
        })
        .eq("id", existing.id);
      return { ok: true };
    }

    await supabaseAdmin.from("marketing_subscribers").insert({
      email,
      phone: data.phone,
      full_name: data.fullName,
      source: data.source,
    });
    return { ok: true };
  });

/** Staff view of the notification list. */
export const listSubscribers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as unknown as { supabase: any; userId: string };
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    const list = (roles ?? []).map((r: { role: string }) => r.role);
    if (!list.includes("admin") && !list.includes("staff")) throw new Error("Forbidden");

    const { data } = await supabase
      .from("marketing_subscribers")
      .select("id, email, phone, full_name, source, is_subscribed, created_at")
      .order("created_at", { ascending: false })
      .limit(500);

    return (data ?? []) as {
      id: string;
      email: string;
      phone: string | null;
      full_name: string | null;
      source: string;
      is_subscribed: boolean;
      created_at: string;
    }[];
  });

async function requireStaff(context: unknown) {
  const { supabase, userId } = context as { supabase: any; userId: string };
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const list = (roles ?? []).map((r: { role: string }) => r.role);
  if (!list.includes("admin") && !list.includes("staff")) throw new Error("Forbidden");
}

export const setSubscriberStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), subscribed: z.boolean() }).parse(input))
  .handler(async ({ context, data }) => {
    await requireStaff(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("marketing_subscribers")
      .update({ is_subscribed: data.subscribed })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteSubscriber = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await requireStaff(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("marketing_subscribers").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
