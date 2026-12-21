import { getSupabaseServerConfig, requireAdminSession } from './_authCrypto.mjs';

const ALLOWED_TABLES = new Set([
  'site_settings',
  'site_google_reviews',
  'site_articles',
  'site_video_ads',
  'site_events',
  'site_contact_messages',
  'team_members',
  'practice_areas',
  'site_values',
  'site_workflow',
  'site_gallery',
  'media_library',
]);

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Método não permitido.' }, { status: 405 });
  }

  const cfg = getSupabaseServerConfig();
  if (!cfg.apiKey) {
    return Response.json({ ok: false, error: 'Configuração de banco ausente.' }, { status: 500 });
  }

  const auth = await requireAdminSession(req, cfg);
  if (!auth.ok) {
    return Response.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const action = String(body?.action || '').trim();
    const table = String(body?.table || '').trim();

    if (!ALLOWED_TABLES.has(table)) {
      return Response.json({ ok: false, error: 'Tabela não autorizada.' }, { status: 403 });
    }

    const baseHeaders = {
      apikey: cfg.apiKey,
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    const matchParams = new URLSearchParams();
    if (body?.match && typeof body.match === 'object') {
      for (const [k, v] of Object.entries(body.match)) {
        if (/^[a-zA-Z0-9_]+$/.test(k)) {
          matchParams.append(k, `eq.${v}`);
        }
      }
    }

    if (action === 'select') {
      matchParams.set('select', '*');
      if (body?.order?.column && /^[a-zA-Z0-9_]+$/.test(body.order.column)) {
        const dir = body.order.ascending === false ? 'desc' : 'asc';
        matchParams.set('order', `${body.order.column}.${dir}`);
      }
      const res = await fetch(`${cfg.url}/rest/v1/${table}?${matchParams.toString()}`, {
        headers: baseHeaders,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return Response.json({ ok: false, error: data?.message || 'Erro ao consultar dados.' }, { status: 400 });
      }
      return Response.json({ ok: true, data }, { status: 200 });
    }

    if (action === 'insert' || action === 'upsert') {
      const headers = {
        ...baseHeaders,
        Prefer:
          action === 'upsert'
            ? 'resolution=merge-duplicates,return=representation'
            : 'return=representation',
      };
      const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body?.data),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return Response.json({ ok: false, error: data?.message || 'Erro ao salvar dados.' }, { status: 400 });
      }
      return Response.json({ ok: true, data }, { status: 200 });
    }

    if (action === 'update') {
      const res = await fetch(`${cfg.url}/rest/v1/${table}?${matchParams.toString()}`, {
        method: 'PATCH',
        headers: { ...baseHeaders, Prefer: 'return=representation' },
        body: JSON.stringify(body?.data),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return Response.json({ ok: false, error: data?.message || 'Erro ao atualizar dados.' }, { status: 400 });
      }
      return Response.json({ ok: true, data }, { status: 200 });
    }

    if (action === 'delete') {
      const res = await fetch(`${cfg.url}/rest/v1/${table}?${matchParams.toString()}`, {
        method: 'DELETE',
        headers: baseHeaders,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        return Response.json({ ok: false, error: data?.message || 'Erro ao excluir registro.' }, { status: 400 });
      }
      return Response.json({ ok: true }, { status: 200 });
    }

    return Response.json({ ok: false, error: 'Operação inválida.' }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: 'Erro interno na operação administrativa.' }, { status: 500 });
  }
};

export const config = {
  path: '/api/admin-db',
  method: ['POST', 'OPTIONS'],
};
