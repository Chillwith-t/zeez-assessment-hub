import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return reply({ error: "Server configuration is missing." }, 500);

    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return reply({ error: "Please sign in again." }, 401);
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) return reply({ error: "Please sign in again." }, 401);

    const { data: caller, error: callerError } = await admin.from("profiles")
      .select("role").eq("id", userData.user.id).maybeSingle();
    if (callerError || caller?.role !== "admin") return reply({ error: "Administrator access is required." }, 403);

    const { type, id } = await req.json();
    if (!["student", "result"].includes(type) || typeof id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return reply({ error: "Invalid record." }, 400);
    }

    if (type === "result") {
      const { data: deleted, error } = await admin.from("exam_attempts")
        .delete().eq("id", id).select("id").maybeSingle();
      if (error) return reply({ error: error.message }, 500);
      if (!deleted) return reply({ error: "Examination attempt not found." }, 404);
      return reply({ success: true });
    }

    // The student list may use either the profile ID or the student row ID.
    let { data: profile, error: profileError } = await admin.from("profiles")
      .select("id, role").eq("id", id).maybeSingle();
    if (profileError) return reply({ error: profileError.message }, 500);
    if (!profile) {
      const { data: student, error } = await admin.from("students").select("profile_id").eq("id", id).maybeSingle();
      if (error) return reply({ error: error.message }, 500);
      if (student) {
        const lookup = await admin.from("profiles").select("id, role").eq("id", student.profile_id).maybeSingle();
        if (lookup.error) return reply({ error: lookup.error.message }, 500);
        profile = lookup.data;
      }
    }
    if (!profile || profile.role !== "student") return reply({ error: "Student not found." }, 404);

    const { error: attemptsError } = await admin.from("exam_attempts").delete().eq("student_id", profile.id);
    if (attemptsError) return reply({ error: attemptsError.message }, 500);
    const { error: accountError } = await admin.auth.admin.deleteUser(profile.id);
    if (accountError) return reply({ error: `Results were removed, but account deletion failed: ${accountError.message}` }, 500);
    return reply({ success: true });
  } catch (error) {
    return reply({ error: error instanceof Error ? error.message : "Unable to delete record." }, 500);
  }
});
