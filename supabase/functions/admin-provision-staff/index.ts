/**
 * MOCK.AI — Super Admin New Staff Account Provisioning Edge Function
 *
 * Deployed to Supabase Edge Functions: /functions/v1/admin-provision-staff
 *
 * Allows verified SUPER_ADMIN accounts to create brand-new Supabase Auth
 * accounts (email + password) and immediately assign staff roles & permissions
 * inside public.staff_roles with immutable audit logging.
 *
 * Security Guarantees:
 * - Never trusts client role flags or unauthenticated requests.
 * - Verifies caller JWT via Supabase Auth /auth/v1/user and confirms active
 *   role = 'SUPER_ADMIN' in public.staff_roles via service role.
 * - Strict password & email validation before provisioning.
 * - CORS origin whitelist (never wildcard in production).
 */

export interface ProvisionStaffRequestBody {
  action?: 'CREATE_STAFF' | 'RESET_PASSWORD';
  targetUserId?: string;
  email?: string;
  password?: string;
  newPassword?: string;
  fullName?: string;
  role?: 'STAFF' | 'MODERATOR' | 'CONTENT_REVIEWER' | 'SUPPORT' | 'ADMIN' | 'SUPER_ADMIN';
  permissions?: string[];
  reason?: string;
}

const ALLOWED_STAFF_ROLES = new Set([
  'STAFF',
  'MODERATOR',
  'CONTENT_REVIEWER',
  'SUPPORT',
  'ADMIN',
  'SUPER_ADMIN',
]);

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

function getEnv(key: string): string {
  if (typeof (globalThis as any).Deno !== 'undefined') {
    return (globalThis as any).Deno.env.get(key) || '';
  }
  return (globalThis as any).process?.env?.[key] || '';
}

function resolveCorsOrigin(origin: string | null): string | null {
  if (!origin) return null;
  const configured = getEnv('ALLOWED_ORIGINS');
  const list = configured
    ? configured.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_ALLOWED_ORIGINS;
  if (list.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin;
  }
  return null;
}

function buildHeaders(origin: string | null): Record<string, string> {
  const allowedOrigin = resolveCorsOrigin(origin);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    Vary: 'Origin',
  };
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }
  return headers;
}

function jsonResponse(
  payload: Record<string, unknown>,
  status: number,
  origin: string | null
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: buildHeaders(origin),
  });
}

export async function handleAdminProvisionStaffRequest(
  req: Request,
  fetchImpl: typeof fetch = fetch
): Promise<Response> {
  const origin = req.headers.get('origin');

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildHeaders(origin) });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ code: 'METHOD_NOT_ALLOWED', message: 'Only POST is supported.' }, 405, origin);
  }

  const supabaseUrl = getEnv('SUPABASE_URL').replace(/\/+$/, '');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      {
        code: 'SERVER_MISCONFIGURED',
        message: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in Edge Function environment.',
      },
      500,
      origin
    );
  }

  const authHeader = req.headers.get('authorization') || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!bearerMatch?.[1]) {
    return jsonResponse({ code: 'AUTHENTICATION_REQUIRED', message: 'Missing Bearer token.' }, 401, origin);
  }
  const callerJwt = bearerMatch[1].trim();

  try {
    // 1. Verify caller identity with Supabase Auth
    const callerRes = await fetchImpl(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${callerJwt}`,
      },
    });
    if (!callerRes.ok) {
      return jsonResponse({ code: 'INVALID_SESSION', message: 'Caller authentication failed.' }, 401, origin);
    }
    const callerUser = (await callerRes.json()) as { id?: string; email?: string; user_metadata?: any };
    if (!callerUser?.id) {
      return jsonResponse({ code: 'INVALID_SESSION', message: 'Authenticated user missing.' }, 401, origin);
    }

    // 2. Verify caller strictly holds SUPER_ADMIN role in public.staff_roles
    const roleCheckRes = await fetchImpl(
      `${supabaseUrl}/rest/v1/staff_roles?user_id=eq.${encodeURIComponent(callerUser.id)}&select=role`,
      {
        method: 'GET',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );
    if (!roleCheckRes.ok) {
      return jsonResponse({ code: 'AUTH_CHECK_FAILED', message: 'Failed to verify staff role.' }, 500, origin);
    }
    const roles = (await roleCheckRes.json()) as Array<{ role?: string }>;
    if (!Array.isArray(roles) || roles[0]?.role !== 'SUPER_ADMIN') {
      return jsonResponse(
        { code: 'FORBIDDEN', message: 'Only verified SUPER_ADMIN accounts can provision new staff users.' },
        403,
        origin
      );
    }

    // 3. Parse & validate payload
    let body: ProvisionStaffRequestBody & Record<string, unknown>;
    try {
      body = (await req.json()) as any;
    } catch {
      return jsonResponse({ code: 'MALFORMED_JSON', message: 'Invalid JSON request body.' }, 400, origin);
    }

    if ('isSuperAdmin' in body || 'bypassAuth' in body || 'grantedBy' in body) {
      return jsonResponse(
        { code: 'PRIVILEGED_BYPASS_FORBIDDEN', message: 'Unauthorized control parameters rejected.' },
        403,
        origin
      );
    }

    const action = String(body.action || 'CREATE_STAFF').trim().toUpperCase();

    if (action === 'RESET_PASSWORD') {
      const targetUserId = String(body.targetUserId || '').trim();
      const newPassword = String(body.newPassword ?? body.password ?? '');
      const reason = String(body.reason || 'Staff password updated by Super Admin').trim();

      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) {
        return jsonResponse(
          { code: 'INVALID_USER_ID', message: 'A valid target staff User UID is required.' },
          400,
          origin
        );
      }
      if (newPassword.length < 8) {
        return jsonResponse(
          { code: 'WEAK_PASSWORD', message: 'New password must be at least 8 characters long.' },
          400,
          origin
        );
      }

      // Confirm target belongs to verified staff_roles (scoped strictly to staff accounts)
      const targetRoleRes = await fetchImpl(
        `${supabaseUrl}/rest/v1/staff_roles?user_id=eq.${encodeURIComponent(targetUserId)}&select=role`,
        {
          method: 'GET',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
        }
      );
      if (!targetRoleRes.ok) {
        return jsonResponse(
          { code: 'TARGET_CHECK_FAILED', message: 'Failed to verify target staff role.' },
          500,
          origin
        );
      }
      const targetRoles = (await targetRoleRes.json()) as Array<{ role?: string }>;
      if (!Array.isArray(targetRoles) || !targetRoles[0]?.role) {
        return jsonResponse(
          {
            code: 'TARGET_NOT_STAFF',
            message: 'Password reset via staff endpoint is restricted to members in staff_roles.',
          },
          404,
          origin
        );
      }

      const updateRes = await fetchImpl(
        `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(targetUserId)}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          body: JSON.stringify({ password: newPassword }),
        }
      );

      if (!updateRes.ok) {
        const errPayload = (await updateRes.json().catch(() => ({}))) as any;
        return jsonResponse(
          {
            code: 'AUTH_PASSWORD_UPDATE_FAILED',
            message: errPayload?.msg || errPayload?.message || 'Failed to update staff password in Supabase Auth.',
          },
          400,
          origin
        );
      }

      // Audit log (never store password value)
      await fetchImpl(`${supabaseUrl}/rest/v1/community_audit_logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({
          staff_user_id: callerUser.id,
          staff_user_name: callerUser.user_metadata?.full_name || callerUser.email || 'Super Admin',
          action: 'STAFF_PASSWORD_RESET',
          target_type: 'ROLE',
          target_id: targetUserId,
          previous_state: null,
          new_state: { target_staff_role: targetRoles[0].role, password_reset: true },
          reason,
        }),
      });

      return jsonResponse({ success: true, user_id: targetUserId }, 200, origin);
    }

    if (action !== 'CREATE_STAFF') {
      return jsonResponse(
        { code: 'INVALID_ACTION', message: `Unsupported action "${action}".` },
        400,
        origin
      );
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const fullName = String(body.fullName || '').trim() || email.split('@')[0];
    const role = String(body.role || 'STAFF').trim().toUpperCase();
    const permissions = Array.isArray(body.permissions)
      ? body.permissions.map((p) => String(p).trim()).filter(Boolean)
      : [];
    const reason = String(body.reason || 'Provisioned by Super Admin').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ code: 'INVALID_EMAIL', message: 'A valid staff email address is required.' }, 400, origin);
    }
    if (password.length < 8) {
      return jsonResponse(
        { code: 'WEAK_PASSWORD', message: 'Password must be at least 8 characters long.' },
        400,
        origin
      );
    }
    if (!ALLOWED_STAFF_ROLES.has(role)) {
      return jsonResponse({ code: 'INVALID_ROLE', message: `Unsupported staff role "${role}".` }, 400, origin);
    }

    // 4. Create brand-new Supabase Auth user via Admin API
    const createRes = await fetchImpl(`${supabaseUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: 'TEACHER',
        },
      }),
    });

    const createdPayload = (await createRes.json()) as any;
    if (!createRes.ok || !createdPayload?.id) {
      return jsonResponse(
        {
          code: 'AUTH_CREATE_FAILED',
          message: createdPayload?.msg || createdPayload?.message || 'Could not create Auth account.',
        },
        400,
        origin
      );
    }

    const newUserId = createdPayload.id as string;

    // 5. Grant staff role inside public.staff_roles
    const upsertRoleRes = await fetchImpl(`${supabaseUrl}/rest/v1/staff_roles?on_conflict=user_id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({
        user_id: newUserId,
        role,
        permissions,
        granted_by: callerUser.id,
      }),
    });

    if (!upsertRoleRes.ok) {
      return jsonResponse(
        {
          code: 'STAFF_ROLE_INSERT_FAILED',
          message: 'Auth user created, but assigning staff role in staff_roles failed.',
        },
        500,
        origin
      );
    }

    // 6. Append immutable audit entry
    await fetchImpl(`${supabaseUrl}/rest/v1/community_audit_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        staff_user_id: callerUser.id,
        staff_user_name: callerUser.user_metadata?.full_name || callerUser.email || 'Super Admin',
        action: 'STAFF_ACCOUNT_PROVISIONED',
        target_type: 'ROLE',
        target_id: newUserId,
        previous_state: null,
        new_state: { email, full_name: fullName, role, permissions },
        reason,
      }),
    });

    return jsonResponse(
      {
        success: true,
        user_id: newUserId,
        email,
        full_name: fullName,
        role,
        permissions,
      },
      200,
      origin
    );
  } catch (err: any) {
    console.error('Unhandled admin-provision-staff error:', err);
    return jsonResponse(
      {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Unexpected server error while provisioning staff member.',
      },
      500,
      origin
    );
  }
}

if (
  typeof (globalThis as any).Deno !== 'undefined' &&
  typeof (globalThis as any).Deno.serve === 'function'
) {
  (globalThis as any).Deno.serve((req: Request) => handleAdminProvisionStaffRequest(req));
}
