import crypto from 'node:crypto';
import {
  getSupabaseServerConfig,
  getSigningSecret,
  verifyPassword,
  hashPassword,
  signToken,
  requireAdminSession,
} from './_authCrypto.mjs';

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const failedAttempts = new Map();

function getRateKey(req, email) {
  const ip =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for') ||
    'unknown';
  return `${ip}::${email}`;
}

function isRateLimited(key) {
  const entry = failedAttempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    failedAttempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key) {
  const entry = failedAttempts.get(key);
  if (!entry || Date.now() > entry.resetAt) {
    failedAttempts.set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
  } else {
    entry.count += 1;
    failedAttempts.set(key, entry);
  }
}

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  const { url, apiKey } = getSupabaseServerConfig();
  const signingSecret = getSigningSecret();

  if (!apiKey || !signingSecret) {
    return Response.json(
      { ok: false, error: 'Configuração de autenticação do servidor incompleta.' },
      { status: 500 }
    );
  }

  // GET /api/admin-login validates an active Bearer session token
  if (req.method === 'GET') {
    const auth = await requireAdminSession(req, { url, apiKey });
    if (!auth.ok) {
      return Response.json({ ok: false, error: auth.error }, { status: auth.status });
    }
    return Response.json({ ok: true, user: auth.user }, { status: 200 });
  }

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Método não permitido.' }, { status: 405 });
  }

  try {
    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '').trim();

    if (!email || !password) {
      return Response.json(
        { ok: false, error: 'Informe e-mail e senha.' },
        { status: 400 }
      );
    }

    const rateKey = getRateKey(req, email);
    if (isRateLimited(rateKey)) {
      return Response.json(
        {
          ok: false,
          error: 'Muitas tentativas inválidas. Aguarde alguns minutos ou solicite recuperação por e-mail.',
        },
        { status: 429 }
      );
    }

    const res = await fetch(
      `${url}/rest/v1/site_admin_users?email=ilike.${encodeURIComponent(email)}&select=id,name,email,password,role,status&limit=5`,
      {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json',
        },
      }
    );

    if (!res.ok) {
      return Response.json(
        { ok: false, error: 'Não foi possível validar suas credenciais no momento.' },
        { status: 502 }
      );
    }

    const rows = await res.json();
    const user = Array.isArray(rows)
      ? rows.find((r) => String(r.email || '').trim().toLowerCase() === email)
      : null;

    if (!user) {
      recordFailure(rateKey);
      return Response.json(
        { ok: false, error: 'E-mail ou senha incorretos.' },
        { status: 401 }
      );
    }

    if (user.status === 'Inativo') {
      return Response.json(
        { ok: false, error: 'Este usuário administrativo está inativo.' },
        { status: 403 }
      );
    }

    const check = verifyPassword(password, user.password);
    if (!check.valid) {
      recordFailure(rateKey);
      return Response.json(
        { ok: false, error: 'E-mail ou senha incorretos.' },
        { status: 401 }
      );
    }

    failedAttempts.delete(rateKey);

    // Transparently upgrade legacy plaintext password to scrypt hash on login
    if (check.needsUpgrade) {
      const upgradedHash = hashPassword(password);
      await fetch(`${url}/rest/v1/site_admin_users?id=eq.${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: upgradedHash }),
      }).catch(() => {});
    }

    const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
    const sessionToken = signToken(
      {
        uid: user.id,
        email: user.email,
        role: user.role,
        exp: expiresAt,
        jti: crypto.randomBytes(8).toString('hex'),
      },
      signingSecret
    );

    return Response.json(
      {
        ok: true,
        session: {
          userId: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: sessionToken,
          loggedAt: new Date().toISOString(),
          expiresAt,
        },
      },
      { status: 200 }
    );
  } catch {
    return Response.json(
      { ok: false, error: 'Erro interno ao processar autenticação.' },
      { status: 500 }
    );
  }
};

export const config = {
  path: '/api/admin-login',
  method: ['GET', 'POST', 'OPTIONS'],
};
