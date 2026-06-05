import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  try {
    const { order_id } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: order } = await supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("id", order_id)
      .single();

    if (!order) return new Response("Order not found", { status: 404 });

    const { data: settings } = await supabase
      .from("store_settings")
      .select("telegram_bot_token, telegram_chat_id")
      .single();

    if (!settings?.telegram_bot_token || !settings?.telegram_chat_id) {
      return new Response("Telegram not configured", { status: 200 });
    }

    const itemsText = order.items
      ?.map((i: any) => `• ${i.product_name_snapshot} × ${i.quantity} = ${i.line_total.toLocaleString()} so'm`)
      .join("\n") || "";

    const message = `🛋 *Yangi buyurtma!*\n\n` +
      `📋 *Raqam:* ${order.order_number}\n` +
      `👤 *Mijoz:* ${order.customer_name}\n` +
      `📞 *Telefon:* ${order.customer_phone}\n` +
      `🚚 *Yetkazib berish:* ${order.delivery_type === "delivery" ? "Yetkazib berish" : "O'zi oladi"}\n` +
      (order.delivery_address_text ? `📍 *Manzil:* ${order.delivery_address_text}\n` : "") +
      `💳 *To'lov:* ${order.payment_type}\n\n` +
      `📦 *Mahsulotlar:*\n${itemsText}\n\n` +
      `💰 *Jami: ${order.total_amount.toLocaleString()} so'm*`;

    await fetch(
      `https://api.telegram.org/bot${settings.telegram_bot_token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: settings.telegram_chat_id,
          text: message,
          parse_mode: "Markdown",
        }),
      }
    );

    return new Response("OK", { status: 200 });
  } catch (err) {
    return new Response(String(err), { status: 500 });
  }
});
