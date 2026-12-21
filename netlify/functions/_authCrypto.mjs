import crypto from 'node:crypto';

const DEFAULT_SUPABASE_URL = 'https://njuysucmnnqrzncirquc.supabase.co';

export const getServerEnv = (key) => {
  try {
    if (typeof Netlify !== 'undefined' && Netlify?.env?.get) {
      return Netlify.env.get(key) || '';
    }
  } catch {}
  return (typeof process !== 'undefined' && process.env && process.env[key]) || '';
};

export const getSupabaseServerConfig = () => {
  const url = getServerEnv('VITE_SUPABASE_URL') || DEFAULT_SUPABASE_URL;
  const serviceKey = getServerEnv('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = getServerEnv('VITE_SUPABASE_ANON_KEY');
  const apiKey = serviceKey || anonKey;
  return { url, apiKey, hasServiceRole: Boolean(serviceKey) };
};

export const getSigningSecret = () => {
  const secret =
    getServerEnv('PASSWORD_RESET_SECRET') ||
    getServerEnv('SUPABASE_SERVICE_ROLE_KEY');
  return secret;
};

export function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plainPassword, storedPassword) {
  if (!plainPassword || !storedPassword) {
    return { valid: false, needsUpgrade: false };
  }

  const stored = String(storedPassword);
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { valid: false, needsUpgrade: false };
    const [, salt, hexHash] = parts;
    const expectedBuf = Buffer.from(hexHash, 'hex');
    const actualBuf = crypto.scryptSync(String(plainPassword), salt, 64);
    if (expectedBuf.length !== actualBuf.length) {
      return { valid: false, needsUpgrade: false };
    }
    return {
      valid: crypto.timingSafeEqual(expectedBuf, actualBuf),
      needsUpgrade: false,
    };
  }

  // Legacy plaintext compatibility using constant-time SHA-256 comparison
  const a = crypto.createHash('sha256').update(String(plainPassword).trim()).digest();
  const b = crypto.createHash('sha256').update(stored.trim()).digest();
  return {
    valid: crypto.timingSafeEqual(a, b),
    needsUpgrade: true,
  };
}

export function passwordFingerprint(storedPassword) {
  return crypto
    .createHash('sha256')
    .update(String(storedPassword || ''))
    .digest('hex')
    .slice(0, 16);
}

const toBase64Url = (input) =>
  Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

const fromBase64Url = (str) => {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
};

export function signToken(payload, secret) {
  const headerB64 = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = toBase64Url(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const sig = toBase64Url(crypto.createHmac('sha256', secret).update(data).digest());
  return `${data}.${sig}`;
}

export function verifySignedToken(token, secret) {
  if (!token || !secret || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  const data = `${headerB64}.${payloadB64}`;
  const expectedSig = toBase64Url(crypto.createHmac('sha256', secret).update(data).digest());

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(fromBase64Url(payloadB64));
    if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function validateStrongPassword(password) {
  const p = String(password || '');
  if (p.length < 8) {
    return 'A senha deve ter no mínimo 8 caracteres.';
  }
  if (!/[A-Z]/.test(p)) {
    return 'A senha deve conter ao menos 1 letra maiúscula.';
  }
  if (!/[a-z]/.test(p)) {
    return 'A senha deve conter ao menos 1 letra minúscula.';
  }
  if (!/[0-9]/.test(p)) {
    return 'A senha deve conter ao menos 1 número.';
  }
  if (!/[^A-Za-z0-9]/.test(p)) {
    return 'A senha deve conter ao menos 1 caractere especial (ex: @, #, $, !).';
  }
  return null;
}

export function maskEmail(email) {
  const parts = String(email || '').split('@');
  if (parts.length !== 2) return '***';
  const [local, domain] = parts;
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(3, local.length - 2))}@${domain}`;
}

export async function requireAdminSession(req, { url, apiKey }, requiredRole = null) {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const secret = getSigningSecret();

  if (!token || !secret) {
    return { ok: false, status: 401, error: 'Sessão administrativa ausente ou não autorizada.' };
  }

  const payload = verifySignedToken(token, secret);
  if (!payload || !payload.uid || !payload.email) {
    return { ok: false, status: 401, error: 'Sessão inválida ou expirada. Faça login novamente.' };
  }

  const res = await fetch(
    `${url}/rest/v1/site_admin_users?id=eq.${encodeURIComponent(payload.uid)}&select=id,name,email,role,status&limit=1`,
    {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    }
  );

  if (!res.ok) {
    return { ok: false, status: 502, error: 'Erro ao validar sessão no banco de dados.' };
  }

  const rows = await res.json();
  const user = Array.isArray(rows) && rows[0] ? rows[0] : null;
  if (!user || user.status !== 'Ativo') {
    return { ok: false, status: 401, error: 'Usuário administrativo inativo ou removido.' };
  }

  if (requiredRole && user.role !== requiredRole) {
    return { ok: false, status: 403, error: 'Permissão insuficiente para esta operação.' };
  }

  return { ok: true, user, payload };
}
