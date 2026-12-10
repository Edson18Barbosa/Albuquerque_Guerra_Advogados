const DEFAULT_SUPABASE_URL = 'https://njuysucmnnqrzncirquc.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_QzSiD5K-GRSXGLjJ87owlw_9QaSmGKp';
const DEFAULT_FALLBACK_EMAIL = 'contato@albuquerqueguerra.adv.br';

const getEnv = (key) => {
  try {
    if (typeof Netlify !== 'undefined' && Netlify?.env?.get) {
      return Netlify.env.get(key) || '';
    }
  } catch {}
  return (typeof process !== 'undefined' && process.env && process.env[key]) || '';
};

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

async function resolveDestinationEmail(fallbackFromClient) {
  const supabaseUrl = getEnv('VITE_SUPABASE_URL') || DEFAULT_SUPABASE_URL;
  const supabaseKey = getEnv('VITE_SUPABASE_ANON_KEY') || DEFAULT_SUPABASE_ANON_KEY;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `${supabaseUrl}/rest/v1/site_settings?id=eq.global&select=contact_notification_email,contact_email`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Accept: 'application/json',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (res.ok) {
      const rows = await res.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      const dbEmail = row?.contact_notification_email || row?.contact_email;
      if (dbEmail && dbEmail.includes('@')) {
        return dbEmail.trim();
      }
    }
  } catch (err) {
    console.warn('Could not fetch notification email from Supabase:', err?.message || err);
  }

  if (fallbackFromClient && fallbackFromClient.includes('@')) {
    return fallbackFromClient.trim();
  }
  return DEFAULT_FALLBACK_EMAIL;
}

async function sendViaResend({ apiKey, fromEmail, toEmail, data }) {
  const subject = `Novo Contato do Site: ${data.name} (${data.area || 'Geral'})`;
  const html = `
    <div style="font-family: Georgia, serif; background:#101616; color:#F6F3EC; padding:32px; border-radius:12px; max-width:620px; margin:0 auto; border:1px solid #D8CBB3;">
      <p style="color:#D8CBB3; font-size:11px; letter-spacing:2px; text-transform:uppercase; margin:0 0 8px;">Albuquerque Guerra Advogados</p>
      <h2 style="color:#FFFDF8; font-weight:400; margin:0 0 20px; font-size:24px;">Nova Mensagem de Contato</h2>
      <table style="width:100%; border-collapse:collapse; font-family: Arial, sans-serif; font-size:14px;">
        <tr><td style="padding:10px 0; color:#D8CBB3; width:160px; border-bottom:1px solid #243030;"><strong>Nome Completo:</strong></td><td style="padding:10px 0; color:#FFFDF8; border-bottom:1px solid #243030;">${escapeHtml(data.name)}</td></tr>
        <tr><td style="padding:10px 0; color:#D8CBB3; border-bottom:1px solid #243030;"><strong>E-mail:</strong></td><td style="padding:10px 0; color:#FFFDF8; border-bottom:1px solid #243030;">${escapeHtml(data.email)}</td></tr>
        <tr><td style="padding:10px 0; color:#D8CBB3; border-bottom:1px solid #243030;"><strong>Telefone / WhatsApp:</strong></td><td style="padding:10px 0; color:#FFFDF8; border-bottom:1px solid #243030;">${escapeHtml(data.phone)}</td></tr>
        <tr><td style="padding:10px 0; color:#D8CBB3; border-bottom:1px solid #243030;"><strong>Área de Interesse:</strong></td><td style="padding:10px 0; color:#FFFDF8; border-bottom:1px solid #243030;">${escapeHtml(data.area)}</td></tr>
        <tr><td style="padding:10px 0; color:#D8CBB3; border-bottom:1px solid #243030;"><strong>Data de Envio:</strong></td><td style="padding:10px 0; color:#FFFDF8; border-bottom:1px solid #243030;">${escapeHtml(data.sentAt)}</td></tr>
      </table>
      <div style="margin-top:20px; padding:16px; background:#151f1f; border-left:3px solid #D8CBB3; border-radius:6px; font-family: Arial, sans-serif; font-size:14px; line-height:1.6; color:#F6F3EC; white-space:pre-line;">
        ${escapeHtml(data.message)}
      </div>
    </div>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail || 'Site Albuquerque Guerra <onboarding@resend.dev>',
      to: [toEmail],
      reply_to: data.email,
      subject,
      html,
    }),
  });

  const body = await res.json().catch(() => ({}));
  return {
    delivered: res.ok,
    status: res.status,
    provider: 'resend',
    detail: body?.id || body?.message || `HTTP ${res.status}`,
  };
}

async function sendViaFormSubmit({ toEmail, siteUrl, data }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: siteUrl,
        Referer: `${siteUrl}/`,
      },
      body: JSON.stringify({
        _subject: `Novo Contato do Site: ${data.name} (${data.area || 'Geral'})`,
        _replyto: data.email,
        _captcha: 'false',
        _template: 'table',
        'Nome Completo': data.name,
        'E-mail': data.email,
        'Telefone / WhatsApp': data.phone,
        'Área de Interesse': data.area,
        Mensagem: data.message,
        'Data de Envio': data.sentAt,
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

    return {
      delivered: res.ok && successFlag,
      needsActivation,
      status: res.status,
      provider: 'formsubmit',
      detail: msg || `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      delivered: false,
      needsActivation: false,
      status: 504,
      provider: 'formsubmit',
      detail: err?.name === 'AbortError' ? 'Tempo limite excedido ao contatar FormSubmit' : String(err?.message || err),
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async (req, context) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const payload = await req.json();
    const name = String(payload?.name || '').trim();
    const email = String(payload?.email || '').trim();
    const phone = String(payload?.phone || '').trim();
    const area = String(payload?.area || 'Geral').trim();
    const message = String(payload?.message || '').trim();

    if (!name || !email || !phone || !message) {
      return Response.json(
        { ok: false, error: 'Campos obrigatórios não preenchidos.' },
        { status: 400 }
      );
    }

    const destinationEmail = await resolveDestinationEmail(payload?.sent_to_email);
    const sentAt = new Date().toLocaleString('pt-BR', { timeZone: 'America/Recife' });
    const siteUrl = context?.site?.url || 'https://albuquerqueguerraadvogados.netlify.app';
    const data = { name, email, phone, area, message, sentAt };

    const resendKey = getEnv('RESEND_API_KEY');
    const resendFrom = getEnv('RESEND_FROM_EMAIL');

    let result;
    if (resendKey) {
      result = await sendViaResend({
        apiKey: resendKey,
        fromEmail: resendFrom,
        toEmail: destinationEmail,
        data,
      });
    } else {
      result = await sendViaFormSubmit({
        toEmail: destinationEmail,
        siteUrl,
        data,
      });
    }

    return Response.json(
      {
        ok: true,
        destinationEmail,
        ...result,
      },
      { status: 200 }
    );
  } catch (err) {
    return Response.json(
      { ok: false, error: String(err?.message || err) },
      { status: 500 }
    );
  }
};

export const config = {
  path: '/api/send-contact-email',
  method: ['POST', 'OPTIONS'],
};
