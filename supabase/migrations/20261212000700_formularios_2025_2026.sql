-- ============================================================================
-- 0007 · FORMULÁRIOS PCI (jun/2025) e PRM (mar/2026) — docs/caixa/regras-cartilha.md, seção 10
-- Pergunta de EPS, dados do DATec, ambientes antes/depois da reforma,
-- manifestação da CIHAR.
-- ============================================================================

alter table public.projetos
  add column usa_eps boolean not null default false,
  add column eps_fornecedor text,
  add column datec_nome text,
  add column datec_numero text,
  add column datec_validade date,
  add column datec_detentor text,
  -- Reforma (PRM): ambientes antes/depois e se há alteração de área
  add column reforma_ambientes_antes text,
  add column reforma_ambientes_depois text,
  add column reforma_altera_area boolean;

comment on column public.projetos.usa_eps is 'Pergunta obrigatória da PCI/PRM. EPS fora da NBR 17073 torna o sistema inovador.';

insert into public.tipos_documento (codigo, nome, grupo, validade_dias, ordem) values
  ('cihar', 'Manifestação favorável da CIHAR', 'inovador', null, 56);
