-- =============================================================================
-- BeautyPro ETAPA 1 — Schema de governação de cancelamento de vendas
-- Seguro para reexecutar (IF NOT EXISTS). NÃO apaga dados.
-- NÃO implementa ainda o fluxo de cancelar venda (Etapa 2).
-- =============================================================================

-- 1) Suspensão global de cancelamentos no salão
ALTER TABLE public.salao_config
  ADD COLUMN IF NOT EXISTS cancelamentos_suspensos boolean NOT NULL DEFAULT false;

ALTER TABLE public.salao_config
  ADD COLUMN IF NOT EXISTS cancelamentos_suspensos_em timestamptz;

ALTER TABLE public.salao_config
  ADD COLUMN IF NOT EXISTS cancelamentos_suspensos_por uuid REFERENCES auth.users(id);

COMMENT ON COLUMN public.salao_config.cancelamentos_suspensos IS
  'Se true, nenhuma execução de cancelamento de venda é aceite no salão.';

-- 2) Capacidades por membro (profiles) — defaults seguros: tudo false
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cancel_solicitar boolean NOT NULL DEFAULT false;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cancel_aprovar boolean NOT NULL DEFAULT false;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cancel_executar boolean NOT NULL DEFAULT false;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cancel_consultar_historico boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.profiles.cancel_aprovar IS
  'Opção B: pode aprovar cancelamentos com idade > 15 min (servidor). Só por concessão do owner.';

-- 3) Chave de cancelamento (hash) — uma por utilizador no salão
CREATE TABLE IF NOT EXISTS public.cancel_authorization_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salao_id uuid NOT NULL REFERENCES public.saloes(id),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  key_hash text NOT NULL,
  key_hint text,
  granted_by uuid NOT NULL REFERENCES auth.users(id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by uuid REFERENCES auth.users(id),
  active boolean NOT NULL DEFAULT true,
  UNIQUE (salao_id, user_id)
);

CREATE INDEX IF NOT EXISTS cancel_auth_keys_salao_user_idx
  ON public.cancel_authorization_keys (salao_id, user_id)
  WHERE active = true;

COMMENT ON TABLE public.cancel_authorization_keys IS
  'Hash da chave individual de cancelamento. Texto claro nunca é persistido.';

-- 4) Auditoria de governação (concessões, revogações, suspensões, tentativas)
CREATE TABLE IF NOT EXISTS public.cancel_governance_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salao_id uuid NOT NULL REFERENCES public.saloes(id),
  actor_user_id uuid REFERENCES auth.users(id),
  target_user_id uuid REFERENCES auth.users(id),
  event_type text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cancel_gov_audit_salao_created_idx
  ON public.cancel_governance_audit (salao_id, created_at DESC);

COMMENT ON COLUMN public.cancel_governance_audit.event_type IS
  'Ex.: grant_caps, revoke_key, suspend_salon, resume_salon, blocked_attempt';

-- 5) RLS mínima: só authenticated do mesmo salão via profiles
ALTER TABLE public.cancel_authorization_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cancel_governance_audit ENABLE ROW LEVEL SECURITY;

-- Leitura: membros do salão (ajuste fino depois nas Edge com service role)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'cancel_authorization_keys' AND policyname = 'cancel_keys_select_own_salao'
  ) THEN
    CREATE POLICY cancel_keys_select_own_salao ON public.cancel_authorization_keys
      FOR SELECT TO authenticated
      USING (
        salao_id IN (
          SELECT profiles.salao_id FROM public.profiles
          WHERE profiles.user_id = auth.uid()
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'cancel_governance_audit' AND policyname = 'cancel_audit_select_own_salao'
  ) THEN
    CREATE POLICY cancel_audit_select_own_salao ON public.cancel_governance_audit
      FOR SELECT TO authenticated
      USING (
        salao_id IN (
          SELECT profiles.salao_id FROM public.profiles
          WHERE profiles.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Escrita de keys/audit: preferir Edge com service role (não abrir INSERT amplo ao cliente).
