-- ============================================================================
-- 0003 · ORÇAMENTO — CUB-SP, área equivalente (NBR 12721), 20 serviços da PCI,
-- percentuais-modelo, curvas de cronograma, orçamentos versionados e cronograma
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PARÂMETROS DO ESCRITÓRIO (linha única)
-- ----------------------------------------------------------------------------
create table public.parametros (
  id boolean primary key default true check (id),
  cub_desonerado_padrao boolean not null default true,   -- escolha padrão em novos orçamentos
  bdi_padrao_pct numeric(5,2) not null default 0 check (bdi_padrao_pct >= 0),
  atualizado_em timestamptz not null default now()
);
insert into public.parametros (id) values (true);
create trigger parametros_atualizado_em before update on public.parametros
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- CUB-SP (Sinduscon-SP): mês × tipo × padrão × desoneração
-- ----------------------------------------------------------------------------
create table public.cub_sp (
  id uuid primary key default gen_random_uuid(),
  mes_ref date not null check (extract(day from mes_ref) = 1),   -- 1º dia do mês
  tipo text not null check (tipo in
    ('R1', 'PP4', 'R8', 'R16', 'PIS', 'RP1Q', 'CAL8', 'CSL8', 'CSL16', 'CAL16', 'GI')),
  padrao text not null check (padrao in ('baixo', 'normal', 'alto', 'unico')),  -- PIS/RP1Q/GI: padrão único
  desonerado boolean not null,
  valor_m2 numeric(12,2) not null check (valor_m2 > 0),
  fonte text,
  criado_por uuid references public.perfis(id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (mes_ref, tipo, padrao, desonerado)
);
create trigger cub_sp_atualizado_em before update on public.cub_sp
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- COEFICIENTES DE ÁREA EQUIVALENTE (NBR 12721) — editáveis
-- ----------------------------------------------------------------------------
create table public.coef_area_equivalente (
  id uuid primary key default gen_random_uuid(),
  categoria text not null unique,
  coef_min numeric(4,2) not null,
  coef_max numeric(4,2) not null,
  coef_padrao numeric(4,2) not null,
  ordem smallint not null default 0,
  observacao text,
  check (coef_min >= 0 and coef_min <= coef_padrao and coef_padrao <= coef_max)
);

-- ----------------------------------------------------------------------------
-- 20 SERVIÇOS DA PCI com faixa de incidência aceitável (% do custo)
-- ----------------------------------------------------------------------------
create table public.servicos_pci (
  item smallint primary key check (item between 1 and 20),
  servico text not null,
  incidencia_min_pct numeric(5,2) not null,
  incidencia_max_pct numeric(5,2) not null,
  check (incidencia_min_pct >= 0 and incidencia_min_pct <= incidencia_max_pct and incidencia_max_pct <= 100)
);

-- Distribuição padrão por tipologia × padrão (ponto de partida do orçamento)
create table public.percentuais_modelo (
  tipologia text not null,
  padrao text not null check (padrao in ('baixo', 'normal', 'alto')),
  item smallint not null references public.servicos_pci(item),
  percentual numeric(5,2) not null check (percentual between 0 and 100),
  primary key (tipologia, padrao, item)
);

-- ----------------------------------------------------------------------------
-- CURVAS DE REFERÊNCIA DO CRONOGRAMA (aba Curvas_padrão)
-- % acumulado nas etapas 1..24, por faixa de valor do imóvel (VA)
-- ----------------------------------------------------------------------------
create table public.curvas_referencia (
  id smallint generated always as identity primary key,
  intervalo smallint not null check (intervalo between 1 and 3),
  descricao text not null,
  va_min numeric(14,2),           -- exclusivo (null = sem limite inferior)
  va_max numeric(14,2),           -- inclusivo/exclusivo conforme descrição
  velocidade text not null check (velocidade in ('lenta', 'normal', 'rapida')),
  acumulado_pct numeric(5,2)[] not null check (array_length(acumulado_pct, 1) = 24),
  unique (intervalo, velocidade)
);

-- ----------------------------------------------------------------------------
-- OPÇÕES DAS LISTAS FECHADAS DA PCI (aba Lista) — memorial descritivo
-- ----------------------------------------------------------------------------
create table public.opcoes_pci (
  lista text not null,            -- ex.: 'cobertura', 'sistema_construtivo'
  ordem smallint not null,
  valor text not null,
  primary key (lista, ordem)
);

-- ----------------------------------------------------------------------------
-- ORÇAMENTOS (versionados por projeto; congelam o CUB do mês de referência)
-- ----------------------------------------------------------------------------
create table public.orcamentos (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  versao smallint not null default 1 check (versao > 0),
  status text not null default 'rascunho' check (status in ('rascunho', 'finalizado', 'substituido')),

  -- CUB congelado
  mes_ref_cub date not null,
  tipologia text not null,
  padrao text not null check (padrao in ('baixo', 'normal', 'alto', 'unico')),
  desonerado boolean not null,
  cub_valor_m2 numeric(12,2) not null check (cub_valor_m2 > 0),

  -- Totais (recalculados pelo app a cada salvamento)
  area_equivalente_m2 numeric(12,2) not null default 0,
  custo_servicos numeric(14,2) not null default 0,      -- área equivalente × CUB (20 serviços)
  bdi_pct numeric(5,2) not null default 0 check (bdi_pct >= 0),
  valor_bdi numeric(14,2) not null default 0,
  custo_com_bdi numeric(14,2) not null default 0,
  total_adicionais numeric(14,2) not null default 0,     -- itens fora do CUB (NBR 12721)
  valor_terreno numeric(14,2) not null default 0,
  custo_total_producao numeric(14,2) not null default 0,
  custo_m2 numeric(12,2) not null default 0,

  -- Prazo / cronograma
  prazo_meses smallint check (prazo_meses between 1 and 24),
  pct_pre_executado numeric(5,2) not null default 0 check (pct_pre_executado between 0 and 100),

  justificativas text,           -- serviços fora da faixa de incidência
  observacoes text,
  criado_por uuid references public.perfis(id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (projeto_id, versao)
);
create trigger orcamentos_atualizado_em before update on public.orcamentos
  for each row execute function public.set_atualizado_em();

-- Áreas reais por categoria × coeficiente (copiado no momento do orçamento)
create table public.orcamento_areas (
  id uuid primary key default gen_random_uuid(),
  orcamento_id uuid not null references public.orcamentos(id) on delete cascade,
  categoria text not null,
  area_real_m2 numeric(10,2) not null check (area_real_m2 >= 0),
  coeficiente numeric(4,2) not null check (coeficiente >= 0),
  area_equivalente_m2 numeric(12,2) generated always as (round(area_real_m2 * coeficiente, 2)) stored,
  ordem smallint not null default 0
);
create index orcamento_areas_orc_idx on public.orcamento_areas (orcamento_id);

-- Distribuição nos 20 serviços da PCI
create table public.orcamento_itens (
  orcamento_id uuid not null references public.orcamentos(id) on delete cascade,
  item smallint not null references public.servicos_pci(item),
  percentual numeric(5,2) not null check (percentual between 0 and 100),
  valor numeric(14,2) not null default 0,
  justificativa text,
  primary key (orcamento_id, item)
);

-- Serviços adicionais (demolição, fundações especiais, contenção, piscina…)
create table public.orcamento_adicionais (
  id uuid primary key default gen_random_uuid(),
  orcamento_id uuid not null references public.orcamentos(id) on delete cascade,
  descricao text not null,
  valor numeric(14,2) not null check (valor >= 0),
  ordem smallint not null default 0
);
create index orcamento_adicionais_orc_idx on public.orcamento_adicionais (orcamento_id);

-- Cronograma físico-financeiro: % acumulado por etapa (0 = pré-executado)
create table public.cronograma_etapas (
  orcamento_id uuid not null references public.orcamentos(id) on delete cascade,
  etapa smallint not null check (etapa between 0 and 24),
  pct_acumulado numeric(5,2) not null check (pct_acumulado between 0 and 100),
  primary key (orcamento_id, etapa)
);

-- ----------------------------------------------------------------------------
-- RLS
-- Dados de trabalho (CUB mensal, orçamentos): qualquer membro.
-- Tabelas de referência (PCI, NBR, parâmetros): todos leem, só sócio altera.
-- ----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['cub_sp', 'orcamentos', 'orcamento_areas', 'orcamento_itens', 'orcamento_adicionais', 'cronograma_etapas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Membros gerenciam %1$s" on public.%1$I for all to authenticated using (public.is_member()) with check (public.is_member())', t);
  end loop;

  foreach t in array array['parametros', 'coef_area_equivalente', 'servicos_pci', 'percentuais_modelo', 'curvas_referencia', 'opcoes_pci'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Membros leem %1$s" on public.%1$I for select to authenticated using (public.is_member())', t);
    execute format('create policy "Sócio altera %1$s" on public.%1$I for all to authenticated using (public.is_socio()) with check (public.is_socio())', t);
  end loop;
end $$;
