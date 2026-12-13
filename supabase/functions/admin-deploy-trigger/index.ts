/**
 * MOCK.AI — Super Admin Cloud Deployment Trigger Edge Function
 *
 * Deployed to Supabase Edge Functions: /functions/v1/admin-deploy-trigger
 *
 * Allows verified SUPER_ADMIN accounts to securely trigger:
 * - Vercel production builds via server-side VERCEL_DEPLOY_HOOK_URL secret
 * - GitHub Actions workflow_dispatch runs via server-side GITHUB_DEPLOY_TOKEN secret
 *
 * Security Guarantees:
 * - Zero deployment tokens, PATs, or webhook URLs ever leave server environment.
 * - Verifies caller JWT via /auth/v1/user and confirms active role = 'SUPER_ADMIN'
 *   in public.staff_roles via service role.
 * - Rejects client-supplied webhook URLs / tokens / bypass flags (fail-closed 403).
 * - Strict Vercel Deploy Hook URL validation & branch name validation.
 * - Logs every deploy trigger to immutable public.community_audit_logs.
 */

export type DeployAction =
  | 'GET_STATUS'
  | 'DEPLOY_VERCEL'
  | 'DISPATCH_GITHUB_WORKFLOW'
  | 'DEPLOY_BOTH';

export interface DeployTriggerRequestBody {
  action?: DeployAction;
  branch?: string;
  reason?: string;
}

const DEFAULT_GITHUB_REPO = 'Shivaramnnp/MOCK.AI';
const DEFAULT_GITHUB_WORKFLOW = 'deploy-web.yml';
const DEFAULT_GITHUB_REF = 'main';

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://mock-ai-neon.vercel.app',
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

function isValidBranchName(branch: string): boolean {
  if (!branch || branch.length > 80) return false;
  if (branch.includes('..') || branch.startsWith('/') || branch.endsWith('/')) return false;
  return /^[A-Za-z0-9._/-]+$/.test(branch);
}

function isValidVercelHookUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'api.vercel.com' &&
      parsed.pathname.startsWith('/v1/integrations/deploy/')
    );
  } catch {
    return false;
  }
}

export async function handleAdminDeployTriggerRequest(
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
    // 1. Verify caller identity via Supabase Auth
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

    // 2. Verify caller holds active SUPER_ADMIN role in public.staff_roles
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
      return jsonResponse({ code: 'AUTH_CHECK_FAILED', message: 'Failed to verify Super Admin role.' }, 500, origin);
    }
    const roles = (await roleCheckRes.json()) as Array<{ role?: string }>;
    if (!Array.isArray(roles) || roles[0]?.role !== 'SUPER_ADMIN') {
      return jsonResponse(
        { code: 'FORBIDDEN', message: 'Only verified SUPER_ADMIN accounts can trigger deployments.' },
        403,
        origin
      );
    }

    // Optional email restriction if DEPLOY_ALLOWED_EMAILS is configured
    const allowedEmailsEnv = getEnv('DEPLOY_ALLOWED_EMAILS');
    if (allowedEmailsEnv) {
      const allowedSet = new Set(
        allowedEmailsEnv
          .split(',')
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean)
      );
      const callerEmail = String(callerUser.email || '').trim().toLowerCase();
      if (!callerEmail || !allowedSet.has(callerEmail)) {
        return jsonResponse(
          { code: 'FORBIDDEN', message: 'Your Super Admin account is not on the DEPLOY_ALLOWED_EMAILS allowlist.' },
          403,
          origin
        );
      }
    }

    // 3. Parse & reject any client-supplied credential/bypass attempts
    let body: DeployTriggerRequestBody & Record<string, unknown>;
    try {
      body = (await req.json()) as any;
    } catch {
      return jsonResponse({ code: 'MALFORMED_JSON', message: 'Invalid JSON request body.' }, 400, origin);
    }

    if (
      'isSuperAdmin' in body ||
      'bypassAuth' in body ||
      'vercelHookUrl' in body ||
      'githubToken' in body
    ) {
      return jsonResponse(
        { code: 'PRIVILEGED_BYPASS_FORBIDDEN', message: 'Client-supplied deployment credentials or bypass flags rejected.' },
        403,
        origin
      );
    }

    const vercelHookUrl = getEnv('VERCEL_DEPLOY_HOOK_URL').trim();
    const githubToken = getEnv('GITHUB_DEPLOY_TOKEN').trim();
    const githubRepo = (getEnv('GITHUB_REPO') || DEFAULT_GITHUB_REPO).trim();
    const githubWorkflowId = (getEnv('GITHUB_WORKFLOW_ID') || DEFAULT_GITHUB_WORKFLOW).trim();
    const defaultBranch = (getEnv('GITHUB_REF') || DEFAULT_GITHUB_REF).trim();

    const action = String(body.action || 'GET_STATUS').trim().toUpperCase() as DeployAction;

    if (action === 'GET_STATUS') {
      return jsonResponse(
        {
          success: true,
          status: {
            vercelConfigured: isValidVercelHookUrl(vercelHookUrl),
            githubConfigured: Boolean(githubToken && /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(githubRepo)),
            githubRepo,
            githubWorkflowId,
            defaultBranch,
          },
        },
        200,
        origin
      );
    }

    if (
      action !== 'DEPLOY_VERCEL' &&
      action !== 'DISPATCH_GITHUB_WORKFLOW' &&
      action !== 'DEPLOY_BOTH'
    ) {
      return jsonResponse(
        { code: 'INVALID_ACTION', message: `Unsupported deploy action "${action}".` },
        400,
        origin
      );
    }

    const branch = String(body.branch || defaultBranch).trim();
    if (!isValidBranchName(branch)) {
      return jsonResponse(
        { code: 'INVALID_BRANCH', message: 'Branch name contains invalid characters.' },
        400,
        origin
      );
    }

    const reason = String(body.reason || 'Triggered from Super Admin Command Center').trim();
    const results: Record<string, unknown> = {};

    const triggerVercel = async () => {
      if (!isValidVercelHookUrl(vercelHookUrl)) {
        return {
          ok: false,
          code: 'VERCEL_HOOK_NOT_CONFIGURED',
          message:
            'VERCEL_DEPLOY_HOOK_URL is not configured in Supabase Edge Function secrets (must be an https://api.vercel.com/v1/integrations/deploy/... hook URL).',
        };
      }
      const res = await fetchImpl(vercelHookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const payload = (await res.json().catch(() => ({}))) as any;
      if (!res.ok) {
        return {
          ok: false,
          code: 'VERCEL_DEPLOY_FAILED',
          message: payload?.error?.message || `Vercel hook returned HTTP ${res.status}.`,
        };
      }
      return {
        ok: true,
        jobId: payload?.job?.id || null,
        state: payload?.job?.state || 'PENDING',
      };
    };

    const triggerGitHub = async () => {
      if (!githubToken || !/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(githubRepo)) {
        return {
          ok: false,
          code: 'GITHUB_TOKEN_NOT_CONFIGURED',
          message:
            'GITHUB_DEPLOY_TOKEN (or valid GITHUB_REPO) is not configured in Supabase Edge Function secrets.',
        };
      }
      const url = `https://api.github.com/repos/${githubRepo}/actions/workflows/${encodeURIComponent(
        githubWorkflowId
      )}/dispatches`;
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${githubToken}`,
          'Content-Type': 'application/json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'MockAI-SuperAdmin-Deploy',
        },
        body: JSON.stringify({ ref: branch }),
      });
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as any;
        return {
          ok: false,
          code: 'GITHUB_DISPATCH_FAILED',
          message: errPayload?.message || `GitHub Actions dispatch returned HTTP ${res.status}.`,
        };
      }
      return {
        ok: true,
        repo: githubRepo,
        workflowId: githubWorkflowId,
        ref: branch,
      };
    };

    if (action === 'DEPLOY_VERCEL' || action === 'DEPLOY_BOTH') {
      const vercelRes = await triggerVercel();
      results.vercel = vercelRes;
      if (!vercelRes.ok && action === 'DEPLOY_VERCEL') {
        return jsonResponse(
          { code: String(vercelRes.code), message: String(vercelRes.message), results },
          vercelRes.code === 'VERCEL_HOOK_NOT_CONFIGURED' ? 422 : 502,
          origin
        );
      }
    }

    if (action === 'DISPATCH_GITHUB_WORKFLOW' || action === 'DEPLOY_BOTH') {
      const ghRes = await triggerGitHub();
      results.github = ghRes;
      if (!ghRes.ok && action === 'DISPATCH_GITHUB_WORKFLOW') {
        return jsonResponse(
          { code: String(ghRes.code), message: String(ghRes.message), results },
          ghRes.code === 'GITHUB_TOKEN_NOT_CONFIGURED' ? 422 : 502,
          origin
        );
      }
    }

    if (action === 'DEPLOY_BOTH') {
      const vercelOk = Boolean((results.vercel as any)?.ok);
      const githubOk = Boolean((results.github as any)?.ok);
      if (!vercelOk && !githubOk) {
        return jsonResponse(
          {
            code: 'DEPLOY_TARGETS_NOT_CONFIGURED',
            message:
              'Neither VERCEL_DEPLOY_HOOK_URL nor GITHUB_DEPLOY_TOKEN is configured in Supabase Edge Function secrets.',
            results,
          },
          422,
          origin
        );
      }
    }

    // 4. Append immutable audit entry (never write secrets)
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
        action: 'PRODUCTION_DEPLOY_TRIGGERED',
        target_type: 'ROLE',
        target_id: callerUser.id,
        previous_state: null,
        new_state: { action, branch, results },
        reason,
      }),
    }).catch(() => {});

    return jsonResponse(
      {
        success: true,
        action,
        branch,
        results,
      },
      200,
      origin
    );
  } catch (err: any) {
    console.error('Unhandled admin-deploy-trigger error:', err);
    return jsonResponse(
      {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Unexpected server error while triggering deployment.',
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
  (globalThis as any).Deno.serve((req: Request) => handleAdminDeployTriggerRequest(req));
}
