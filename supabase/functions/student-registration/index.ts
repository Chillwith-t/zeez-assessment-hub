// Public student registration must run server-side.
// Configure verify_jwt=false for this function only.
// Keep SUPABASE_SERVICE_ROLE_KEY in Edge Function secrets; never expose it in frontend code.
// Implement rate limiting and strict input validation before production use.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return reply({ error: "Server configuration is missing." }, 500);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await req.json();
    const fullName = String(body.fullName ?? "").trim();
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!fullName || !username || !password) return reply({ error: "All fields are required." }, 400);
    if (fullName.length > 100) return reply({ error: "Name is too long." }, 400);
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return reply({ error: "Username must be 3–30 characters using letters, numbers, dots, underscores or hyphens." }, 400);
    if (password.length < 8 || password.length > 72) return reply({ error: "Password must be between 8 and 72 characters." }, 400);

    const email = `${username}@students.zeezassessmenthub.com`;
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name: fullName },
    });
    if (createError || !created.user) return reply({ error: createError?.message ?? "Could not create account." }, 400);

    const userId = created.user.id;
    const { error: profileError } = await admin.from("profiles").insert({
      id: userId, full_name: fullName, username, role: "student",
    });
    if (profileError) {
      await admin.auth.admin.deleteUser(userId);
      return reply({ error: profileError.message }, 400);
    }

    const { data: student, error: studentError } = await admin.from("students")
      .insert({ profile_id: userId }).select("admission_number").single();
    if (studentError) {
      await admin.auth.admin.deleteUser(userId);
      return reply({ error: studentError.message }, 400);
    }
    return reply({ message: "Account created.", admissionNumber: student.admission_number });
  } catch (error) {
    return reply({ error: error instanceof Error ? error.message : "Unexpected error." }, 500);
  }
});