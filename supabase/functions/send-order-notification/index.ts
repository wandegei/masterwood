import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("SITE_URL") || "https://masterwood-henna.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);

const labels: Record<string, string> = {
  pending: "Received",
  confirmed: "Confirmed",
  in_production: "In production",
  ready: "Ready",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  const serviceKey = secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");
  if (!supabaseUrl || !serviceKey || !resendKey || !fromEmail) {
    return json({ error: "Email notifications are not configured yet." }, 503);
  }

  let payload: { event?: string; order_ref?: string; email?: string; order_id?: string };
  try { payload = await request.json(); } catch { return json({ error: "Invalid request body." }, 400); }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  let order: any;

  if (payload.event === "order_created") {
    const email = String(payload.email || "").trim().toLowerCase();
    const orderRef = String(payload.order_ref || "").trim();
    if (!email || !orderRef) return json({ error: "Order reference and email are required." }, 400);
    const { data, error } = await admin.from("orders").select("*")
      .eq("order_ref", orderRef).ilike("email", email).maybeSingle();
    if (error || !data) return json({ error: "Order could not be verified." }, 404);
    order = data;
  } else if (payload.event === "status_changed") {
    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Administrator sign-in is required." }, 401);
    const { data: { user }, error: authError } = await admin.auth.getUser(token);
    if (authError || !user) return json({ error: "Administrator sign-in is required." }, 401);
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") return json({ error: "Administrator access is required." }, 403);
    if (!payload.order_id) return json({ error: "Order ID is required." }, 400);
    const { data, error } = await admin.from("orders").select("*").eq("id", payload.order_id).maybeSingle();
    if (error || !data) return json({ error: "Order could not be found." }, 404);
    order = data;
  } else {
    return json({ error: "Unsupported notification event." }, 400);
  }

  if (!order.email) return json({ sent: false, reason: "No customer email was provided." });

  const status = labels[order.status] || order.status || "Updated";
  const created = payload.event === "order_created";
  const subject = created
    ? `We received your Woodline order ${order.order_ref}`
    : `Your Woodline order ${order.order_ref} is now: ${status}`;
  const intro = created
    ? "Thank you for your order. Our team will review availability, delivery timing and payment details, then contact you."
    : `Your order has moved to the following stage: <strong>${escapeHtml(status)}</strong>.`;
  const html = `<!doctype html><html><body style="margin:0;background:#f6f3ed;font-family:Arial,sans-serif;color:#24372e"><div style="max-width:600px;margin:32px auto;background:#fff;padding:32px"><p style="letter-spacing:2px;text-transform:uppercase;color:#98704a">Woodline Interiors</p><h1 style="font-size:25px;font-weight:500">${created ? "Thank you for your order" : "Your order has been updated"}</h1><p style="line-height:1.6">${intro}</p><div style="background:#f6f3ed;padding:18px;margin:24px 0"><p style="margin:0 0 8px;color:#777">Order reference</p><strong style="font-size:20px">${escapeHtml(order.order_ref)}</strong><p style="margin:16px 0 4px;color:#777">Order total</p><strong>UGX ${Number(order.total_ugx || 0).toLocaleString("en-UG")}</strong></div><p style="line-height:1.6">You can contact our workshop if you need assistance. Please keep your order reference for any enquiries.</p><p style="margin-top:28px">Woodline Interiors<br/>Craftsmanship Meets Modern Living.</p><p><a href="https://masterwood-henna.vercel.app/track" style="color:#24372e">Visit order tracking</a></p></div></body></html>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: fromEmail, to: [order.email], subject, html }),
  });
  if (!response.ok) {
    const details = await response.text();
    console.error("Resend delivery failed:", response.status, details);
    return json({ error: "The customer email could not be sent." }, 502);
  }
  return json({ sent: true });
});
