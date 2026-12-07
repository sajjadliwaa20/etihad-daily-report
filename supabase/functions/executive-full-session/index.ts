// Executive full-app link: reuses the EXISTING Executive Auth identity.
// IMPORTANT: Do not enable until write access is audited and RLS guards are verified for ALL sessions of this existing account.
// Never expose a Supabase server/secret key to the browser.
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGIN = "https://report.etihad-operations.com";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVER_KEY = Deno.env.get("DR_SUPABASE_SECRET_KEY") ||
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const EXECUTIVE_EMAIL = (Deno.env.get("DR_EXECUTIVE_DIRECT_EMAIL") || "").trim().toLowerCase();
const EXECUTIVE_AUTH_UID = (Deno.env.get("DR_EXECUTIVE_DIRECT_AUTH_UID") || "").trim();

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Cache-Control": "no-store, private, max-age=0",
  "Pragma": "no-cache",
  "Content-Type": "application/json; charset=utf-8",
  "Vary": "Origin",
  "Referrer-Policy": "no-referrer",
};

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

async function sha256(value: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") {
    if (request.headers.get("origin") !== ALLOWED_ORIGIN) {
      return reply({ error: "Forbidden" }, 403);
    }
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST" || request.headers.get("origin") !== ALLOWED_ORIGIN) {
    return reply({ error: "Forbidden" }, 403);
  }

  if (!SUPABASE_URL || !SERVER_KEY || EXECUTIVE_EMAIL !== "executive@etihad.local" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(EXECUTIVE_AUTH_UID)) {
    console.error("Executive login server configuration missing");
    return reply({ error: "Not configured" }, 503);
  }

  // Disabled until the account has been made read-only by server-side RLS.
  if (Deno.env.get("DR_EXECUTIVE_FULL_LOGIN_ENABLED") !== "true") {
    return reply({ error: "Executive full access is not enabled yet" }, 503);
  }

  try {
    const payload = await request.json();
    const token = typeof payload?.token === "string" ? payload.token : "";
    if (!/^[a-f0-9]{64}$/.test(token)) {
      return reply({ error: "Access denied" }, 403);
    }

    const admin = createClient(SUPABASE_URL, SERVER_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const tokenHash = await sha256(token);
    const { data: access, error: accessError } = await admin
      .from("executive_access_links")
      .select("id")
      .eq("token_hash", tokenHash)
      .eq("is_active", true)
      .maybeSingle();

    if (accessError) {
      console.error("Executive token check failed", accessError);
      return reply({ error: "Authentication temporarily unavailable" }, 503);
    }
    if (!access) return reply({ error: "Access denied" }, 403);

    // The public.users.id may not match auth.users.id in this project.
    // Use the configured Auth UUID and independently verify the exact email and profile.
    // The fixed secret authenticates only the configured EXISTING shared Executive account;
    // never use an administrator or an employee's personal account.
    const { data: profile, error: profileError } = await admin
      .from("users")
      .select("email,role,factory,is_active")
      .eq("email", EXECUTIVE_EMAIL)
      .eq("role", "executive")
      .eq("is_active", true)
      .maybeSingle();

    if (profileError || !profile || profile.factory !== "all") {
      console.error("Configured existing Executive account not available");
      return reply({ error: "Existing Executive account unavailable" }, 503);
    }

    const { data: authRecord, error: authError } =
      await admin.auth.admin.getUserById(EXECUTIVE_AUTH_UID);
    if (
      authError ||
      !authRecord.user ||
      authRecord.user.email?.toLowerCase() !== EXECUTIVE_EMAIL
    ) {
      return reply({ error: "Existing Executive Auth account unavailable" }, 503);
    }

    // A fresh, short-lived, one-use OTP is exchanged in the browser for a
    // normal Supabase session. No long-lived service key leaves the server.
    const { data: magic, error: magicError } =
      await admin.auth.admin.generateLink({
        type: "magiclink",
        email: EXECUTIVE_EMAIL,
      });

    const oneTimeHash = magic?.properties?.hashed_token;
    if (magicError || !oneTimeHash) {
      console.error("Executive OTP generation failed", magicError);
      return reply({ error: "Could not start executive session" }, 503);
    }

    return reply({ token_hash: oneTimeHash, type: "magiclink" });
  } catch (error) {
    console.error("Executive session error", error);
    return reply({ error: "Request could not be processed" }, 500);
  }
});
