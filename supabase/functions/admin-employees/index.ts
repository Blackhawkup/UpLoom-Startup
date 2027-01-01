import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const RETENTION_DAYS = 90;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_RE.test(id);
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const isAllowed =
    origin === "https://uploom.co.in" ||
    origin === "https://www.uploom.co.in" ||
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:") ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);

  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : "https://uploom.co.in",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, PATCH, DELETE, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
}

function jsonResponse(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: getCorsHeaders(req),
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: getCorsHeaders(req) });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(req, 503, { error: "Supabase service environment not configured." });
  }

  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResponse(req, 401, { error: "Missing Authorization Bearer token." });
  }
  const token = authHeader.slice("Bearer ".length).trim();

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Validate caller JWT signature & session
  const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
  if (userErr || !userData?.user) {
    return jsonResponse(req, 401, { error: "Invalid or expired session." });
  }

  // 2. Verify active admin role in public.profiles
  const { data: callerProfile, error: profErr } = await adminClient
    .from("profiles")
    .select("role, deleted_at")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profErr || !callerProfile || callerProfile.role !== "admin" || callerProfile.deleted_at) {
    return jsonResponse(req, 403, { error: "Forbidden: active admin role required." });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    // POST: Create employee OR purge expired 90-day records
    if (req.method === "POST") {
      if (body.action === "purge-expired") {
        const { data: expired, error: expErr } = await adminClient.rpc("get_expired_employee_ids");
        if (expErr) {
          return jsonResponse(req, 500, { error: "Failed to check expired employees." });
        }
        const rows = (expired || []) as Array<{ employee_id: string }>;
        const purgedIds: string[] = [];
        for (const row of rows) {
          if (!isValidUuid(row.employee_id)) continue;
          const { data: verify } = await adminClient
            .from("profiles")
            .select("id, role, deleted_at, purge_at")
            .eq("id", row.employee_id)
            .maybeSingle();
          if (!verify || (verify.role !== "employee" && verify.role !== "manager" && verify.role !== "developer") || !verify.deleted_at || !verify.purge_at) {
            continue;
          }
          const deletedMs = new Date(verify.deleted_at).getTime();
          const purgeMs = new Date(verify.purge_at).getTime();
          const minRetentionMs = 89 * 24 * 60 * 60 * 1000;
          if (purgeMs > Date.now() || purgeMs - deletedMs < minRetentionMs) {
            continue;
          }
          const { error: delErr } = await adminClient.auth.admin.deleteUser(row.employee_id);
          if (!delErr) purgedIds.push(row.employee_id);
        }
        return jsonResponse(req, 200, { ok: true, purgedCount: purgedIds.length, purgedIds });
      }

      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const role = String(body.role || "");
      const department = String(body.department || "Sales");
      const departmentRoleMap: Record<string, "employee" | "manager" | "developer"> = {
        Sales: "employee",
        Management: "manager",
        Development: "developer",
      };
      const resolvedRole = departmentRoleMap[department];

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse(req, 400, { error: "Please provide a valid email address." });
      }
      if (password.length < 8) {
        return jsonResponse(req, 400, { error: "Password must be at least 8 characters long." });
      }
      if (!resolvedRole) {
        return jsonResponse(req, 400, { error: "Unsupported department." });
      }
      if (role && role !== resolvedRole) {
        return jsonResponse(req, 400, { error: "Department and role do not match." });
      }

      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

      if (createErr || !created?.user) {
        return jsonResponse(req, 400, {
          error: createErr?.message || `Failed to create ${resolvedRole} login.`,
        });
      }

      const { data: profile, error: insertErr } = await adminClient
        .from("profiles")
        .insert({
          id: created.user.id,
          email,
          role: resolvedRole,
          department,
          full_name: "",
          phone: "",
          needs_onboarding: true,
        })
        .select("*")
        .single();

      if (insertErr) {
        await adminClient.auth.admin.deleteUser(created.user.id);
        return jsonResponse(req, 500, { error: `Failed to initialize ${resolvedRole} profile.` });
      }

      return jsonResponse(req, 201, { employee: profile });
    }

    // PATCH: Soft-delete (90-day archive) or restore an employee
    if (req.method === "PATCH") {
      const employeeId = String(body.employeeId || "").trim();
      const action = String(body.action || "");

      if (!isValidUuid(employeeId) || (action !== "archive" && action !== "restore")) {
        return jsonResponse(req, 400, { error: "Valid employeeId UUID and action (archive|restore) required." });
      }

      const { data: target } = await adminClient
        .from("profiles")
        .select("id, role, deleted_at, purge_at")
        .eq("id", employeeId)
        .maybeSingle();

      if (!target || (target.role !== "employee" && target.role !== "manager" && target.role !== "developer")) {
        return jsonResponse(req, 404, { error: "Account not found." });
      }

      const now = new Date();
      const purgeAt = new Date(now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000);

      const updateFields =
        action === "archive"
          ? { deleted_at: now.toISOString(), purge_at: purgeAt.toISOString() }
          : { deleted_at: null, purge_at: null };

      const { data: updated, error: updErr } = await adminClient
        .from("profiles")
        .update(updateFields)
        .eq("id", employeeId)
        .select("*")
        .single();

      if (updErr) {
        return jsonResponse(req, 500, { error: "Failed to update employee status." });
      }

      // Immediately block/unblock Auth login & revoke sessions on archive; rollback profile on failure
      const { error: banErr } = await adminClient.auth.admin.updateUserById(employeeId, {
        ban_duration: action === "archive" ? "876000h" : "none",
      });
      if (banErr) {
        await adminClient
          .from("profiles")
          .update({ deleted_at: target.deleted_at, purge_at: target.purge_at })
          .eq("id", employeeId);
        return jsonResponse(req, 500, { error: "Failed to update auth lock; profile change was rolled back." });
      }

      return jsonResponse(req, 200, { employee: updated });
    }

    // DELETE: Two-step permanent delete — employee MUST already be archived (deleted_at IS NOT NULL)
    if (req.method === "DELETE") {
      const employeeId = String(body.employeeId || "").trim();
      if (!isValidUuid(employeeId)) {
        return jsonResponse(req, 400, { error: "Valid employeeId UUID is required." });
      }

      const { data: target } = await adminClient
        .from("profiles")
        .select("id, role, deleted_at")
        .eq("id", employeeId)
        .maybeSingle();

      if (!target || (target.role !== "employee" && target.role !== "manager" && target.role !== "developer")) {
        return jsonResponse(req, 404, { error: "Account not found." });
      }
      if (!target.deleted_at) {
        return jsonResponse(req, 409, {
          error: "Archive the employee first before permanently deleting their record.",
        });
      }

      const { error: delErr } = await adminClient.auth.admin.deleteUser(employeeId);
      if (delErr) {
        return jsonResponse(req, 500, { error: "Failed to permanently delete employee." });
      }

      return jsonResponse(req, 200, { ok: true, deletedId: employeeId });
    }

    return jsonResponse(req, 405, { error: "Method not allowed." });
  } catch {
    return jsonResponse(req, 500, { error: "Unexpected server error." });
  }
});
