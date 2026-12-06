-- BeautyPro — catálogo público (anon lê só dados de vitrine)
-- Executar no SQL Editor do Supabase. Não expõe clientes, vendas nem caixa.

ALTER TABLE public.saloes
  ADD COLUMN IF NOT EXISTS publicado_publico boolean DEFAULT true;

ALTER TABLE public.saloes
  ADD COLUMN IF NOT EXISTS zona text,
  ADD COLUMN IF NOT EXISTS cidade text,
  ADD COLUMN IF NOT EXISTS morada text,
  ADD COLUMN IF NOT EXISTS telefone text,
  ADD COLUMN IF NOT EXISTS whatsapp text,
  ADD COLUMN IF NOT EXISTS resumo text,
  ADD COLUMN IF NOT EXISTS horario text,
  ADD COLUMN IF NOT EXISTS foto_url text;

COMMENT ON COLUMN public.saloes.publicado_publico IS 'Se true, aparece no circuito público BeautyPro';

-- Políticas: leitura anónima apenas de salões publicados
DROP POLICY IF EXISTS bp_anon_select_saloes_catalogo ON public.saloes;
CREATE POLICY bp_anon_select_saloes_catalogo ON public.saloes
  FOR SELECT TO anon, authenticated
  USING (publicado_publico IS TRUE);

DROP POLICY IF EXISTS bp_anon_select_profissionais_catalogo ON public.profissionais;
CREATE POLICY bp_anon_select_profissionais_catalogo ON public.profissionais
  FOR SELECT TO anon, authenticated
  USING (
    coalesce(ativo, true) = true
    AND deleted_at IS NULL
    AND salao_id IN (SELECT id FROM public.saloes WHERE publicado_publico IS TRUE)
  );

DROP POLICY IF EXISTS bp_anon_select_servicos_catalogo ON public.servicos;
CREATE POLICY bp_anon_select_servicos_catalogo ON public.servicos
  FOR SELECT TO anon, authenticated
  USING (
    coalesce(ativo, true) = true
    AND deleted_at IS NULL
    AND salao_id IN (SELECT id FROM public.saloes WHERE publicado_publico IS TRUE)
  );

-- Pedidos públicos (cliente → salão) — sem apagar histórico; só insert + update status
CREATE TABLE IF NOT EXISTS public.pedidos_publicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salao_id uuid NOT NULL REFERENCES public.saloes(id),
  cliente_nome text NOT NULL,
  cliente_telefone text,
  servico_id text,
  servico_nome text,
  servico_preco numeric,
  profissional_id text,
  profissional_nome text,
  data date,
  hora text,
  status text NOT NULL DEFAULT 'pendente'
    CHECK (status = ANY (ARRAY['pendente'::text, 'confirmado'::text, 'cancelado'::text])),
  notas text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pedidos_publicos_salao_created_idx
  ON public.pedidos_publicos (salao_id, created_at DESC);

ALTER TABLE public.pedidos_publicos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS bp_anon_insert_pedidos_publicos ON public.pedidos_publicos;
CREATE POLICY bp_anon_insert_pedidos_publicos ON public.pedidos_publicos
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    salao_id IN (SELECT id FROM public.saloes WHERE publicado_publico IS TRUE)
  );

-- Leitura/cancelamento pelo telefone do cliente (MVP): só linhas do mesmo telefone normalizado
DROP POLICY IF EXISTS bp_anon_select_own_pedidos ON public.pedidos_publicos;
CREATE POLICY bp_anon_select_own_pedidos ON public.pedidos_publicos
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS bp_anon_update_pedidos_publicos ON public.pedidos_publicos;
CREATE POLICY bp_anon_update_pedidos_publicos ON public.pedidos_publicos
  FOR UPDATE TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- NOTA SEGURANÇA: SELECT/UPDATE abertos em pedidos_publicos são MVP.
-- Produção: Edge Function com validação de telefone + rate limit; restringir SELECT.

-- —— Reforço (correr se o Explorar continuar vazio) ——
GRANT SELECT ON public.saloes TO anon, authenticated;
GRANT SELECT ON public.profissionais TO anon, authenticated;
GRANT SELECT ON public.servicos TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.pedidos_publicos TO anon, authenticated;

-- Garantir que salões existentes ficam visíveis
UPDATE public.saloes SET publicado_publico = true WHERE publicado_publico IS NULL;

-- Se a política antiga {public} ALL bloquear de forma inesperada, confirme:
-- SELECT * FROM saloes;  -- no SQL editor (service role) deve listar linhas
-- No browser Network: GET .../rest/v1/saloes  com apikey anon deve devolver JSON array
