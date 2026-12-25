import crypto from 'node:crypto';
import {
  getServerEnv,
  getSupabaseServerConfig,
  getSigningSecret,
  hashPassword,
  verifyPassword,
  passwordFingerprint,
  signToken,
  verifySignedToken,
  validateStrongPassword,
  maskEmail,
} from './_authCrypto.mjs';

const COOLDOWN_MS = 60 * 1000;
const recentResetRequests = new Map();
const RESET_TTL_MS = 15 * 60 * 1000; // 15 minutes

async function fetchAdminByEmail(url, apiKey, email) {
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
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows)
    ? rows.find((r) => String(r.email || '').trim().toLowerCase() === email) || null
    : null;
}

async function fetchAdminById(url, apiKey, id) {
  const res = await fetch(
    `${url}/rest/v1/site_admin_users?id=eq.${encodeURIComponent(id)}&select=id,name,email,password,role,status&limit=1`,
    {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

async function sendResetEmailViaResend({ apiKey, fromEmail, toEmail, userName, resetUrl }) {
  const html = `
    <div style="font-family: Georgia, serif; background:#101616; color:#F6F3EC; padding:36px; border-radius:12px; max-width:600px; margin:0 auto; border:1px solid #D8CBB3;">
      <p style="color:#D8CBB3; font-size:11px; letter-spacing:3px; text-transform:uppercase; margin:0 0 8px;">Albuquerque Guerra Advogados</p>
      <h2 style="color:#FFFDF8; font-weight:400; margin:0 0 18px; font-size:26px;">Redefinição Segura de Senha</h2>
      <p style="font-family: Arial, sans-serif; font-size:14px; line-height:1.7; color:#F6F3EC; margin:0 0 16px;">
        Olá, <strong>${String(userName || 'Administrador').replace(/[<>&"]/g, '')}</strong>.
      </p>
      <p style="font-family: Arial, sans-serif; font-size:14px; line-height:1.7; color:#F6F3EC; margin:0 0 24px;">
        Recebemos uma solicitação para redefinir a senha do seu acesso administrativo. Para sua segurança, este link é <strong>único</strong> e expira em <strong>15 minutos</strong>.
      </p>
      <div style="text-align:center; margin:28px 0;">
        <a href="${resetUrl}" style="display:inline-block; background:#D8CBB3; color:#101616; text-decoration:none; font-family: Arial, sans-serif; font-size:13px; font-weight:700; letter-spacing:1px; text-transform:uppercase; padding:14px 28px; border-radius:8px;">
          Redefinir Minha Senha
        </a>
      </div>
      <p style="font-family: Arial, sans-serif; font-size:12px; line-height:1.6; color:#B7B2A8; margin:20px 0 8px;">
        Caso o botão acima não funcione, copie e cole o endereço abaixo no navegador:
      </p>
      <p style="font-family: monospace; font-size:11px; word-break:break-all; color:#D8CBB3; background:#151f1f; padding:12px; border-radius:6px; border:1px solid #2c3838;">
        ${resetUrl}
      </p>
      <hr style="border:none; border-top:1px solid #243030; margin:24px 0;" />
      <p style="font-family: Arial, sans-serif; font-size:12px; line-height:1.6; color:#9EA09C; margin:0;">
        Se você não solicitou esta alteração, ignore este e-mail com segurança. Nenhuma modificação foi realizada na sua conta.
      </p>
    </div>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail || 'Albuquerque Guerra Admin <onboarding@resend.dev>',
      to: [toEmail],
      subject: 'Redefinição de Senha • Acesso Administrativo Albuquerque Guerra',
      html,
    }),
  });

  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, detail: body?.message || body?.id || `HTTP ${res.status}` };
}

async function sendResetEmailViaFormSubmit({ toEmail, userName, resetUrl, siteBase }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: siteBase,
        Referer: `${siteBase}/`,
      },
      body: JSON.stringify({
        _subject: 'Redefinição de Senha • Acesso Administrativo Albuquerque Guerra',
        _captcha: 'false',
        _template: 'table',
        Titular: String(userName || 'Administrador'),
        Aviso: 'Link exclusivo e de uso único válido por 15 minutos. Se você não solicitou, ignore este e-mail.',
        'Link para Redefinir Senha': resetUrl,
      }),
      signal: controller.signal,
    });
    const text = await res.text();
    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text.slice(0, 200) };
    }
    const successFlag = parsed?.success === true || parsed?.success === 'true';
    const msg = String(parsed?.message || '');
    const needsActivation = msg.toLowerCase().includes('activat');
    return { ok: res.ok && (successFlag || needsActivation), needsActivation, status: res.status, detail: msg };
  } catch (err) {
    return { ok: false, needsActivation: false, status: 504, detail: String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

function resolveSafeSiteBase(req, context) {
  const allowedHosts = new Set([
    'www.albuquerqueguerra.adv.br',
    'albuquerqueguerra.adv.br',
    'alburquerqueguerraadv.netlify.app',
    'albuquerqueguerraadvogados.netlify.app',
    'localhost',
    '127.0.0.1',
  ]);
  const candidates = [
    req.headers.get('origin'),
    req.url,
    context?.site?.url,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const parsed = new URL(raw);
      if (allowedHosts.has(parsed.hostname)) {
        return parsed.origin;
      }
    } catch {}
  }
  return 'https://www.albuquerqueguerra.adv.br';
}

export default async (req, context) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Método não permitido.' }, { status: 405 });
  }

  const { url, apiKey } = getSupabaseServerConfig();
  const signingSecret = getSigningSecret();

  if (!apiKey || !signingSecret) {
    return Response.json(
      { ok: false, error: 'Configuração de segurança do servidor incompleta.' },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const action = String(body?.action || '').trim();

    // 1. REQUEST RESET EMAIL (never confirms email existence, never resets password here)
    if (action === 'request') {
      const email = String(body?.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return Response.json(
          { ok: false, error: 'Informe um endereço de e-mail válido.' },
          { status: 400 }
        );
      }

      const resendKey = getServerEnv('RESEND_API_KEY');
      const resendFrom = getServerEnv('RESEND_FROM_EMAIL');

      const lastReq = recentResetRequests.get(email) || 0;
      if (Date.now() - lastReq < COOLDOWN_MS) {
        return Response.json(
          {
            ok: false,
            error: 'Aguarde 1 minuto antes de solicitar outro e-mail de recuperação.',
          },
          { status: 429 }
        );
      }
      recentResetRequests.set(email, Date.now());

      const user = await fetchAdminByEmail(url, apiKey, email);
      if (user && user.status === 'Ativo') {
        const token = signToken(
          {
            purpose: 'admin-password-reset',
            uid: user.id,
            email: user.email,
            fp: passwordFingerprint(user.password),
            exp: Date.now() + RESET_TTL_MS,
            jti: crypto.randomBytes(12).toString('hex'),
          },
          signingSecret
        );

        const siteBase = resolveSafeSiteBase(req, context);
        const resetUrl = `${siteBase.replace(/\/$/, '')}/admin/reset-password?token=${encodeURIComponent(token)}`;

        const sent = resendKey
          ? await sendResetEmailViaResend({
              apiKey: resendKey,
              fromEmail: resendFrom,
              toEmail: user.email,
              userName: user.name,
              resetUrl,
            })
          : await sendResetEmailViaFormSubmit({
              toEmail: user.email,
              userName: user.name,
              resetUrl,
              siteBase,
            });

        if (!sent.ok) {
          return Response.json(
            {
              ok: false,
              error: `Não foi possível disparar o e-mail de recuperação (${sent.detail}).`,
            },
            { status: 502 }
          );
        }
      }

      // Neutral anti-enumeration message
      return Response.json(
        {
          ok: true,
          message:
            'Se o e-mail informado estiver cadastrado e ativo, enviamos um link seguro para redefinição de senha (válido por 15 minutos). Verifique sua caixa de entrada e spam.',
        },
        { status: 200 }
      );
    }

    // 2. VERIFY RESET TOKEN ON DEDICATED PAGE
    if (action === 'verify') {
      const token = String(body?.token || '').trim();
      const payload = verifySignedToken(token, signingSecret);

      if (!payload || payload.purpose !== 'admin-password-reset') {
        return Response.json(
          { valid: false, error: 'Este link de redefinição é inválido ou já expirou.' },
          { status: 400 }
        );
      }

      const user = await fetchAdminById(url, apiKey, payload.uid);
      if (!user || user.status !== 'Ativo') {
        return Response.json(
          { valid: false, error: 'Usuário não encontrado ou inativo.' },
          { status: 400 }
        );
      }

      // Single-use check: fingerprint must match current stored password
      if (payload.fp !== passwordFingerprint(user.password)) {
        return Response.json(
          { valid: false, error: 'Este link de redefinição já foi utilizado ou invalidado.' },
          { status: 400 }
        );
      }

      return Response.json(
        {
          valid: true,
          maskedEmail: maskEmail(user.email),
        },
        { status: 200 }
      );
    }

    // 3. CONFIRM PASSWORD RESET WITH TOKEN
    if (action === 'confirm') {
      const token = String(body?.token || '').trim();
      const newPassword = String(body?.newPassword || '').trim();
      const confirmPassword = String(body?.confirmPassword || '').trim();

      const payload = verifySignedToken(token, signingSecret);
      if (!payload || payload.purpose !== 'admin-password-reset') {
        return Response.json(
          { ok: false, error: 'Link de redefinição inválido ou expirado. Solicite um novo envio.' },
          { status: 400 }
        );
      }

      if (newPassword !== confirmPassword) {
        return Response.json(
          { ok: false, error: 'As duas senhas digitadas não conferem.' },
          { status: 400 }
        );
      }

      const strengthErr = validateStrongPassword(newPassword);
      if (strengthErr) {
        return Response.json({ ok: false, error: strengthErr }, { status: 400 });
      }

      const user = await fetchAdminById(url, apiKey, payload.uid);
      if (!user || user.status !== 'Ativo') {
        return Response.json(
          { ok: false, error: 'Conta administrativa não encontrada ou inativa.' },
          { status: 400 }
        );
      }

      if (payload.fp !== passwordFingerprint(user.password)) {
        return Response.json(
          { ok: false, error: 'Este link já foi utilizado anteriormente. Solicite um novo.' },
          { status: 400 }
        );
      }

      const sameAsOld = verifyPassword(newPassword, user.password);
      if (sameAsOld.valid) {
        return Response.json(
          { ok: false, error: 'Escolha uma senha diferente da senha atual.' },
          { status: 400 }
        );
      }

      const newHash = hashPassword(newPassword);
      const patchRes = await fetch(
        `${url}/rest/v1/site_admin_users?id=eq.${encodeURIComponent(user.id)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: apiKey,
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ password: newHash }),
        }
      );

      if (!patchRes.ok) {
        return Response.json(
          { ok: false, error: 'Erro ao gravar a nova senha no banco de dados.' },
          { status: 500 }
        );
      }

      return Response.json(
        {
          ok: true,
          message: 'Senha redefinida com sucesso! Você já pode entrar com sua nova senha.',
        },
        { status: 200 }
      );
    }

    return Response.json({ ok: false, error: 'Ação inválida.' }, { status: 400 });
  } catch (err) {
    return Response.json(
      { ok: false, error: 'Erro interno ao processar solicitação de recuperação.' },
      { status: 500 }
    );
  }
};

export const config = {
  path: '/api/admin-password-reset',
  method: ['POST', 'OPTIONS'],
};
