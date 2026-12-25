import { getSupabaseServerConfig, requireAdminSession } from './_authCrypto.mjs';

const TABLE_COLUMNS = {
  site_settings: [
    'id', 'logo_horizontal', 'logo_vertical', 'logo_monogram', 'primary_color',
    'hero_title_part1', 'hero_title_italic', 'hero_subtitle', 'hero_description',
    'hero_cta_text', 'hero_cta_link', 'about_title', 'about_subtitle',
    'about_text_1', 'about_text_2', 'about_image', 'mission_text', 'vision_text',
    'values_list_text', 'contact_phone', 'contact_whatsapp', 'contact_email',
    'contact_notification_email', 'contact_address', 'contact_hours',
    'contact_maps_url', 'google_business_name', 'google_reviews_url',
    'seo_title', 'seo_description', 'social_instagram', 'social_facebook',
    'social_linkedin', 'updated_at',
  ],
  site_google_reviews: [
    'id', 'author_name', 'author_avatar', 'rating', 'relative_time_description',
    'text', 'service_type', 'is_verified', 'review_link', 'is_active', 'created_at',
  ],
  site_articles: [
    'id', 'title', 'slug', 'summary', 'content', 'category', 'author',
    'published_date', 'reading_time', 'cover_image', 'tags', 'is_featured',
    'is_active', 'status', 'created_at',
  ],
  site_video_ads: [
    'id', 'title', 'description', 'video_url', 'thumbnail_url',
    'button_text', 'button_url', 'is_active', 'display_order', 'created_at',
  ],
  site_events: [
    'id', 'title', 'slug', 'short_description', 'full_description', 'category',
    'start_date', 'start_time', 'end_time', 'modality', 'location', 'address',
    'registration_url', 'timezone', 'status', 'is_featured', 'is_active',
    'display_order', 'created_at', 'updated_at',
  ],
  site_contact_messages: [
    'id', 'name', 'email', 'phone', 'area', 'message', 'sent_to_email', 'created_at',
  ],
  team_members: [
    'id', 'name', 'role', 'bio', 'image', 'category', 'display_order',
  ],
  practice_areas: [
    'id', 'number', 'title', 'summary', 'fullContent', 'iconName',
  ],
  site_values: [
    'id', 'title', 'summary', 'fullContent', 'iconName', 'image',
  ],
  site_workflow: [
    'id', 'number', 'title', 'description',
  ],
  site_gallery: [
    'id', 'title', 'category', 'image', 'span',
  ],
  media_library: [
    'id', 'file_name', 'display_name', 'public_url', 'focal_x', 'focal_y',
    'zoom', 'assigned_section', 'created_at',
  ],
};

function sanitizeRow(table, row) {
  if (!row || typeof row !== 'object') return row;
  const normalized = { ...row };

  if (table === 'site_video_ads') {
    if (normalized.button_text === undefined && normalized.cta_text !== undefined) {
      normalized.button_text = normalized.cta_text;
    }
    if (normalized.button_url === undefined && normalized.cta_link !== undefined) {
      normalized.button_url = normalized.cta_link;
    }
  }

  const allowed = TABLE_COLUMNS[table];
  if (!allowed) return normalized;
  const clean = {};
  for (const col of allowed) {
    if (normalized[col] !== undefined) {
      clean[col] = normalized[col];
    }
  }
  return clean;
}

function sanitizePayload(table, data) {
  if (Array.isArray(data)) {
    return data.map((row) => sanitizeRow(table, row));
  }
  return sanitizeRow(table, data);
}

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Método não permitido.' }, { status: 405 });
  }

  const cfg = getSupabaseServerConfig();
  if (!cfg.apiKey) {
    return Response.json({ ok: false, error: 'Configuração de banco de dados ausente.' }, { status: 500 });
  }

  const auth = await requireAdminSession(req, cfg);
  if (!auth.ok) {
    return Response.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const action = String(body?.action || '').trim();

    // Authenticated media upload to storage bucket
    if (action === 'upload_media') {
      const storagePath = String(body?.path || '').replace(/^\/+/, '').trim();
      const base64 = String(body?.base64 || '').trim();
      const contentType = String(body?.contentType || 'application/octet-stream').trim();

      if (!storagePath || storagePath.includes('..') || !base64) {
        return Response.json({ ok: false, error: 'Arquivo ou caminho de destino inválido.' }, { status: 400 });
      }

      const rawBase64 = base64.includes(',') ? base64.split(',').pop() : base64;
      const fileBuffer = Buffer.from(rawBase64, 'base64');

      const uploadRes = await fetch(`${cfg.url}/storage/v1/object/site-media/${storagePath}`, {
        method: 'POST',
        headers: {
          apikey: cfg.apiKey,
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': contentType,
          'x-upsert': 'true',
        },
        body: fileBuffer,
      });

      if (!uploadRes.ok) {
        const errData = await uploadRes.json().catch(() => null);
        return Response.json(
          { ok: false, error: errData?.message || errData?.error || 'Erro ao enviar arquivo para o armazenamento.' },
          { status: 400 }
        );
      }

      const publicUrl = `${cfg.url}/storage/v1/object/public/site-media/${storagePath}`;
      return Response.json({ ok: true, data: { publicUrl, path: storagePath } }, { status: 200 });
    }

    if (action === 'remove_media') {
      const storagePath = String(body?.path || '').replace(/^\/+/, '').trim();
      if (!storagePath || storagePath.includes('..')) {
        return Response.json({ ok: false, error: 'Caminho de mídia inválido.' }, { status: 400 });
      }

      await fetch(`${cfg.url}/storage/v1/object/site-media/${storagePath}`, {
        method: 'DELETE',
        headers: {
          apikey: cfg.apiKey,
          Authorization: `Bearer ${cfg.apiKey}`,
        },
      });
      return Response.json({ ok: true }, { status: 200 });
    }

    const table = String(body?.table || '').trim();
    if (!Object.prototype.hasOwnProperty.call(TABLE_COLUMNS, table)) {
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
      const cleanData = sanitizePayload(table, body?.data);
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
        body: JSON.stringify(cleanData),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return Response.json({ ok: false, error: data?.message || 'Erro ao salvar dados.' }, { status: 400 });
      }
      return Response.json({ ok: true, data }, { status: 200 });
    }

    if (action === 'update') {
      const cleanData = sanitizePayload(table, body?.data);
      const res = await fetch(`${cfg.url}/rest/v1/${table}?${matchParams.toString()}`, {
        method: 'PATCH',
        headers: { ...baseHeaders, Prefer: 'return=representation' },
        body: JSON.stringify(cleanData),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return Response.json({ ok: false, error: data?.message || 'Erro ao atualizar dados.' }, { status: 400 });
      }
      return Response.json({ ok: true, data }, { status: 200 });
    }

    if (action === 'delete') {
      if (!matchParams.toString()) {
        return Response.json({ ok: false, error: 'Filtro obrigatório para exclusão.' }, { status: 400 });
      }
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
  } catch {
    return Response.json({ ok: false, error: 'Erro interno na operação administrativa.' }, { status: 500 });
  }
};

export const config = {
  path: '/api/admin-db',
  method: ['POST', 'OPTIONS'],
};
