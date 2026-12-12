-- ============================================================================
-- 0010 · FASE 3 (ORÇAMENTO)
-- Componentes do BDI, descrição do pré-executado, finalização de versão,
-- checklist técnico do projeto e gravação atômica do orçamento.
-- ============================================================================

alter table public.orcamentos
  add column bdi_componentes jsonb not null default '{}'::jsonb,   -- {ac, al, sr, df, l, i} em %
  add column descricao_pre_executado text,
  add column finalizado_em timestamptz;

-- Checklist técnico do projeto (cartilha v12, itens 4.3 e 4.4): {codigo: 'sim'|'nao'|'na'}
alter table public.projetos
  add column checklist_tecnico jsonb not null default '{}'::jsonb;

-- Grava cabeçalho, áreas, 20 serviços, adicionais e cronograma numa transação só.
-- Roda com os direitos de quem chama (RLS vale normalmente).
create or replace function public.salvar_orcamento(p_id uuid, p_dados jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update public.orcamentos set
    mes_ref_cub = (p_dados->>'mes_ref_cub')::date,
    tipologia = p_dados->>'tipologia',
    padrao = p_dados->>'padrao',
    desonerado = (p_dados->>'desonerado')::boolean,
    cub_valor_m2 = (p_dados->>'cub_valor_m2')::numeric,
    area_equivalente_m2 = (p_dados->>'area_equivalente_m2')::numeric,
    custo_servicos = (p_dados->>'custo_servicos')::numeric,
    bdi_pct = (p_dados->>'bdi_pct')::numeric,
    bdi_componentes = coalesce(p_dados->'bdi_componentes', '{}'::jsonb),
    valor_bdi = (p_dados->>'valor_bdi')::numeric,
    custo_com_bdi = (p_dados->>'custo_com_bdi')::numeric,
    total_adicionais = (p_dados->>'total_adicionais')::numeric,
    valor_terreno = (p_dados->>'valor_terreno')::numeric,
    custo_total_producao = (p_dados->>'custo_total_producao')::numeric,
    custo_m2 = (p_dados->>'custo_m2')::numeric,
    prazo_meses = (p_dados->>'prazo_meses')::smallint,
    pct_pre_executado = (p_dados->>'pct_pre_executado')::numeric,
    descricao_pre_executado = p_dados->>'descricao_pre_executado',
    justificativas = p_dados->>'justificativas',
    observacoes = p_dados->>'observacoes',
    executor = p_dados->>'executor',
    valor_avaliacao = nullif(p_dados->>'valor_avaliacao', '')::numeric
  where id = p_id and status = 'rascunho';
  if not found then
    raise exception 'Orçamento não encontrado ou já finalizado (crie uma nova versão para alterar).';
  end if;

  delete from public.orcamento_areas where orcamento_id = p_id;
  insert into public.orcamento_areas (orcamento_id, categoria, area_real_m2, coeficiente, ordem)
  select p_id, a->>'categoria', (a->>'area_real_m2')::numeric, (a->>'coeficiente')::numeric, ord::smallint
  from jsonb_array_elements(coalesce(p_dados->'areas', '[]'::jsonb)) with ordinality as t(a, ord);

  delete from public.orcamento_itens where orcamento_id = p_id;
  insert into public.orcamento_itens (orcamento_id, item, percentual, valor, justificativa)
  select p_id, (i->>'item')::smallint, (i->>'percentual')::numeric, (i->>'valor')::numeric, nullif(i->>'justificativa', '')
  from jsonb_array_elements(coalesce(p_dados->'itens', '[]'::jsonb)) as t(i);

  delete from public.orcamento_adicionais where orcamento_id = p_id;
  insert into public.orcamento_adicionais (orcamento_id, descricao, valor, ordem)
  select p_id, a->>'descricao', (a->>'valor')::numeric, ord::smallint
  from jsonb_array_elements(coalesce(p_dados->'adicionais', '[]'::jsonb)) with ordinality as t(a, ord);

  delete from public.cronograma_etapas where orcamento_id = p_id;
  insert into public.cronograma_etapas (orcamento_id, etapa, pct_acumulado)
  select p_id, (ord - 1)::smallint, (e #>> '{}')::numeric
  from jsonb_array_elements(coalesce(p_dados->'cronograma', '[]'::jsonb)) with ordinality as t(e, ord);
end;
$$;
grant execute on function public.salvar_orcamento(uuid, jsonb) to authenticated;
