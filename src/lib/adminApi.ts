export interface AdminSessionData {
  userId: string;
  name: string;
  email: string;
  role?: string;
  token?: string;
  loggedAt?: string;
  expiresAt?: number;
}

export const ADMIN_SESSION_KEY = 'albuquerque_guerra_admin_session';

export function getAdminSession(): AdminSessionData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.token) {
      localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(ADMIN_SESSION_KEY);
  }
}

export async function verifyAdminSessionRemote(): Promise<{ valid: boolean; user?: any; unavailable?: boolean }> {
  const session = getAdminSession();
  if (!session?.token) return { valid: false };

  try {
    const res = await fetch('/api/admin-login', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${session.token}`,
        Accept: 'application/json',
      },
    });

    if (res.status === 404) {
      // Plain local Vite dev server without Netlify Functions mounted
      return { valid: true, unavailable: true, user: session };
    }

    if (!res.ok) {
      clearAdminSession();
      return { valid: false };
    }

    const data = await res.json().catch(() => ({}));
    return { valid: Boolean(data?.ok), user: data?.user };
  } catch {
    return { valid: false };
  }
}

export async function adminDb<T = any>(params: {
  action: 'select' | 'insert' | 'update' | 'upsert' | 'delete' | 'upload_media' | 'remove_media';
  table?: string;
  data?: any;
  match?: Record<string, any>;
  order?: { column: string; ascending?: boolean };
  path?: string;
  base64?: string;
  contentType?: string;
}): Promise<{ ok: boolean; data?: T; unavailable?: boolean; error?: string }> {
  const session = getAdminSession();
  if (!session?.token) {
    return { ok: false, error: 'Sessão expirada. Faça login novamente.' };
  }

  try {
    const res = await fetch('/api/admin-db', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(params),
    });

    if (res.status === 404) {
      return { ok: false, unavailable: true };
    }

    if (res.status === 401) {
      clearAdminSession();
      window.location.href = '/admin/login';
      return { ok: false, error: 'Sessão inválida ou expirada.' };
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json?.error || 'Erro ao executar operação.' };
    }

    return { ok: true, data: json?.data };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Erro de conexão.' };
  }
}
