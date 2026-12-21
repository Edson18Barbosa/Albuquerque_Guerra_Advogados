import {
  getSupabaseServerConfig,
  hashPassword,
  requireAdminSession,
  validateStrongPassword,
} from './_authCrypto.mjs';

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  const cfg = getSupabaseServerConfig();
  if (!cfg.apiKey) {
    return Response.json({ ok: false, error: 'Configuração de banco ausente.' }, { status: 500 });
  }

  // Only active Administrador accounts may manage users
  const auth = await requireAdminSession(req, cfg, 'Administrador');
  if (!auth.ok) {
    return Response.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  const headers = {
    apikey: cfg.apiKey,
    Authorization: `Bearer ${cfg.apiKey}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  try {
    if (req.method === 'GET') {
      const res = await fetch(
        `${cfg.url}/rest/v1/site_admin_users?select=id,name,email,role,status,created_at&order=created_at.asc`,
        { headers }
      );
      if (!res.ok) {
        return Response.json({ ok: false, error: 'Falha ao carregar usuários.' }, { status: 502 });
      }
      const users = await res.json();
      return Response.json({ ok: true, users }, { status: 200 });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const id = String(body?.id || `user-${Date.now()}`).trim();
      const name = String(body?.name || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const role = body?.role === 'Administrador' ? 'Administrador' : 'Editor';
      const status = body?.status === 'Inativo' ? 'Inativo' : 'Ativo';
      const rawPassword = String(body?.password || '').trim();

      if (!name || !email) {
        return Response.json({ ok: false, error: 'Nome e e-mail são obrigatórios.' }, { status: 400 });
      }

      // Check whether this user already exists
      const existingRes = await fetch(
        `${cfg.url}/rest/v1/site_admin_users?id=eq.${encodeURIComponent(id)}&select=id,password&limit=1`,
        { headers }
      );
      const existingRows = existingRes.ok ? await existingRes.json() : [];
      const existingUser = Array.isArray(existingRows) && existingRows[0] ? existingRows[0] : null;

      if (!existingUser && !rawPassword) {
        return Response.json(
          { ok: false, error: 'Defina uma senha forte para o novo usuário.' },
          { status: 400 }
        );
      }

      if (rawPassword) {
        const strengthErr = validateStrongPassword(rawPassword);
        if (strengthErr) {
          return Response.json({ ok: false, error: strengthErr }, { status: 400 });
        }
      }

      const payload = {
        id,
        name,
        email,
        role,
        status,
        created_at: body?.created_at || new Date().toISOString(),
        ...(rawPassword
          ? { password: hashPassword(rawPassword) }
          : existingUser?.password
          ? { password: existingUser.password }
          : {}),
      };

      const upsertRes = await fetch(`${cfg.url}/rest/v1/site_admin_users`, {
        method: 'POST',
        headers: {
          ...headers,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(payload),
      });

      if (!upsertRes.ok) {
        const errText = await upsertRes.text();
        return Response.json(
          { ok: false, error: `Erro ao salvar usuário: ${errText}` },
          { status: 400 }
        );
      }

      return Response.json({ ok: true }, { status: 200 });
    }

    if (req.method === 'DELETE') {
      const body = await req.json();
      const targetId = String(body?.id || '').trim();
      if (!targetId) {
        return Response.json({ ok: false, error: 'ID não informado.' }, { status: 400 });
      }
      if (targetId === auth.user.id) {
        return Response.json(
          { ok: false, error: 'Você não pode excluir o próprio usuário conectado.' },
          { status: 400 }
        );
      }

      const delRes = await fetch(
        `${cfg.url}/rest/v1/site_admin_users?id=eq.${encodeURIComponent(targetId)}`,
        { method: 'DELETE', headers }
      );
      if (!delRes.ok) {
        return Response.json({ ok: false, error: 'Erro ao excluir usuário.' }, { status: 400 });
      }
      return Response.json({ ok: true }, { status: 200 });
    }

    return Response.json({ ok: false, error: 'Método não permitido.' }, { status: 405 });
  } catch {
    return Response.json({ ok: false, error: 'Erro interno na gestão de usuários.' }, { status: 500 });
  }
};

export const config = {
  path: '/api/admin-users',
  method: ['GET', 'POST', 'DELETE', 'OPTIONS'],
};
