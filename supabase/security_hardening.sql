-- ==============================================================================
-- SCRIPT DE BLINDAGEM DE SEGURANÇA (RLS) — ALBUQUERQUE GUERRA ADVOGADOS
-- Execute este script UMA VEZ no SQL Editor do Supabase (Database -> SQL Editor).
-- É idempotente (pode ser executado novamente sem erro).
--
-- O QUE ESTE SCRIPT FAZ:
-- 1. Remove as políticas antigas "Public Full Access" que permitiam acesso total à anon key.
-- 2. Bloqueia COMPLETAMENTE a tabela site_admin_users para anon/authenticated
--    (ninguém consegue ler usuários, e-mails, perfis ou hashes via API pública).
-- 3. Restringe site_contact_messages para que visitantes anônimos só possam INSERIR
--    novas mensagens pelo formulário de contato (nunca listar, ler, alterar ou apagar).
-- 4. Restringe as tabelas de conteúdo público (configurações, equipe, áreas, artigos, etc.)
--    para SOMENTE LEITURA (SELECT) via anon key. Todas as alterações administrativas
--    passam exclusivamente pelas Netlify Functions autenticadas com JWT assinado + service_role.
-- ==============================================================================

DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'site_settings', 'site_google_reviews', 'site_articles',
      'site_video_ads', 'site_events', 'site_admin_users',
      'site_contact_messages', 'team_members', 'practice_areas',
      'site_values', 'site_gallery', 'site_workflow', 'media_library'
    ])
  LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Public Full Access on %I" ON public.%I', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Public Read Only on %I" ON public.%I', tbl, tbl);
  END LOOP;

  DROP POLICY IF EXISTS "Public Insert Contact Messages" ON public.site_contact_messages;
END $$;

-- 1. Bloqueio total da tabela de administradores para clientes públicos
REVOKE ALL ON TABLE public.site_admin_users FROM anon, authenticated;

-- 2. Mensagens de contato: somente INSERT anônimo permitido; SELECT/UPDATE/DELETE somente via backend (service_role)
REVOKE ALL ON TABLE public.site_contact_messages FROM anon, authenticated;
GRANT INSERT ON TABLE public.site_contact_messages TO anon, authenticated;

CREATE POLICY "Public Insert Contact Messages"
  ON public.site_contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) > 0
    AND char_length(trim(email)) > 0
    AND char_length(trim(message)) > 0
  );

-- 3. Conteúdo público institucional: somente SELECT anônimo permitido; escrita exclusiva via backend (service_role)
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'site_settings', 'site_google_reviews', 'site_articles',
      'site_video_ads', 'site_events', 'team_members', 'practice_areas',
      'site_values', 'site_gallery', 'site_workflow', 'media_library'
    ])
  LOOP
    EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.%I FROM anon, authenticated', tbl);
    EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated', tbl);
    EXECUTE format('CREATE POLICY "Public Read Only on %I" ON public.%I FOR SELECT TO anon, authenticated USING (true)', tbl, tbl);
  END LOOP;
END $$;

-- 4. Verificar status do RLS após execução
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
