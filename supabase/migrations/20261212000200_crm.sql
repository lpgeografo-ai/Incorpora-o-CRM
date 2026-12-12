-- ============================================================================
-- 0002 · CRM — clientes PF, terrenos, RTs, projetos (funil), tarefas,
-- interações (histórico) e documentos (checklist + arquivos no Storage)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- CLIENTES (pessoa física)
-- ----------------------------------------------------------------------------
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cpf text unique check (cpf is null or cpf ~ '^\d{11}$'),     -- só dígitos
  rg text,
  data_nascimento date,
  estado_civil text check (estado_civil in ('solteiro', 'casado', 'uniao_estavel', 'divorciado', 'viuvo', 'separado')),
  profissao text,
  email text,
  telefone text,
  renda_mensal numeric(12,2) check (renda_mensal is null or renda_mensal >= 0),
  -- composição de renda (cônjuge/2º proponente), comum no financiamento Caixa
  conjuge_nome text,
  conjuge_cpf text check (conjuge_cpf is null or conjuge_cpf ~ '^\d{11}$'),
  conjuge_renda_mensal numeric(12,2) check (conjuge_renda_mensal is null or conjuge_renda_mensal >= 0),
  cep text,
  logradouro text,
  numero text,
  complemento text,
  bairro text,
  municipio text,
  uf char(2) default 'SP',
  origem text,                 -- indicação, Instagram, corretor, Caixa...
  observacoes text,
  criado_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index clientes_nome_idx on public.clientes (lower(nome));
create trigger clientes_atualizado_em before update on public.clientes
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- TERRENOS / IMÓVEIS
-- ----------------------------------------------------------------------------
create table public.terrenos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references public.clientes(id) on delete set null,
  cep text,
  logradouro text,
  numero text,
  complemento text,
  quadra_lote text,
  bairro text,
  municipio text not null,
  uf char(2) not null default 'SP',
  matricula text,
  ori text,                    -- Ofício de Registro de Imóveis
  inscricao_municipal text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  area_m2 numeric(10,2) check (area_m2 is null or area_m2 > 0),
  testada_m numeric(8,2),
  valor_estimado numeric(14,2) check (valor_estimado is null or valor_estimado >= 0),
  proprio boolean not null default true,   -- já é do cliente? (vs. aquisição)
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index terrenos_cliente_idx on public.terrenos (cliente_id);
create trigger terrenos_atualizado_em before update on public.terrenos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- RESPONSÁVEIS TÉCNICOS (RTP = projeto, RTE = execução)
-- ----------------------------------------------------------------------------
create table public.responsaveis_tecnicos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cpf text check (cpf is null or cpf ~ '^\d{11}$'),
  conselho text not null check (conselho in ('CAU', 'CREA', 'CFT')),
  registro text not null,
  uf char(2) not null default 'SP',
  email text,
  telefone text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (conselho, registro)
);
create trigger responsaveis_tecnicos_atualizado_em before update on public.responsaveis_tecnicos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- PROJETOS (um processo de financiamento = um projeto)
-- ----------------------------------------------------------------------------
create table public.projetos (
  id uuid primary key default gen_random_uuid(),
  codigo bigint generated always as identity unique,   -- nº amigável (P-0001)
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  terreno_id uuid references public.terrenos(id) on delete set null,
  titulo text,

  -- Funil do financiamento
  etapa text not null default 'lead' check (etapa in (
    'lead', 'simulacao', 'documentacao', 'projeto_aprovado', 'orcamento_pci',
    'analise_caixa', 'contrato', 'em_obra', 'concluido', 'cancelado'
  )),
  etapa_alterada_em timestamptz not null default now(),
  motivo_cancelamento text,
  responsavel_id uuid references public.perfis(id) on delete set null,

  -- Modalidade (PCI: finalidade)
  finalidade text not null default 'construcao_terreno_proprio' check (finalidade in (
    'aquisicao_terreno_construcao', 'construcao_terreno_proprio', 'ampliacao', 'melhoria'
  )),

  -- Tipologia CUB e padrão de acabamento
  tipologia text not null default 'R1' check (tipologia in
    ('R1', 'PP4', 'R8', 'R16', 'PIS', 'RP1Q', 'CAL8', 'CSL8', 'CSL16', 'CAL16', 'GI')),
  padrao text not null default 'normal' check (padrao in ('baixo', 'normal', 'alto')),
  sistema_construtivo text,     -- lista "Sist. Construtivo" da PCI (opcoes_pci)
  datec text,                   -- se sistema inovador
  selo_casa_azul boolean not null default false,

  -- Áreas e valores (PCI: seção Projeto)
  area_terreno_m2 numeric(10,2),
  area_coberta_padrao_m2 numeric(10,2),
  area_acessoria_coberta_m2 numeric(10,2),
  area_permeavel_m2 numeric(10,2),
  area_construida_total_m2 numeric(10,2),
  valor_terreno numeric(14,2),
  valor_imovel_proposto numeric(14,2),   -- VA: define a faixa das curvas de cronograma
  valor_financiamento numeric(14,2),

  -- Memorial descritivo (listas fechadas da PCI: pavimentos, quartos, cobertura…)
  memorial jsonb not null default '{}'::jsonb,

  -- RTs e documentação
  rtp_id uuid references public.responsaveis_tecnicos(id) on delete set null,
  rte_id uuid references public.responsaveis_tecnicos(id) on delete set null,
  art_rrt_projeto text,
  art_rrt_execucao text,
  alvara_numero text,
  alvara_validade date,
  projeto_aprovado_em date,

  -- Datas do contrato/obra (PLS)
  data_contratacao date,
  data_inicio_obra date,
  data_termino_prevista date,

  observacoes text,
  criado_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),

  constraint projetos_valores_positivos check (
    coalesce(area_terreno_m2, 1) > 0 and coalesce(area_construida_total_m2, 1) > 0
    and coalesce(valor_terreno, 0) >= 0 and coalesce(valor_imovel_proposto, 0) >= 0
  )
);
create index projetos_cliente_idx on public.projetos (cliente_id);
create index projetos_etapa_idx on public.projetos (etapa);
create trigger projetos_atualizado_em before update on public.projetos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- INTERAÇÕES (histórico: notas, contatos e mudanças de etapa)
-- ----------------------------------------------------------------------------
create table public.interacoes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references public.clientes(id) on delete cascade,
  projeto_id uuid references public.projetos(id) on delete cascade,
  tipo text not null default 'nota' check (tipo in
    ('nota', 'ligacao', 'whatsapp', 'email', 'reuniao', 'visita', 'etapa', 'sistema')),
  descricao text not null,
  ocorrida_em timestamptz not null default now(),
  autor_id uuid references public.perfis(id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  constraint interacoes_tem_alvo check (cliente_id is not null or projeto_id is not null)
);
create index interacoes_cliente_idx on public.interacoes (cliente_id, ocorrida_em desc);
create index interacoes_projeto_idx on public.interacoes (projeto_id, ocorrida_em desc);

-- Mudança de etapa do funil: carimba a data e registra no histórico.
create or replace function public.projetos_registra_etapa()
returns trigger language plpgsql as $$
begin
  if new.etapa is distinct from old.etapa then
    new.etapa_alterada_em := now();
    insert into public.interacoes (cliente_id, projeto_id, tipo, descricao)
    values (new.cliente_id, new.id, 'etapa', format('Etapa: %s → %s', old.etapa, new.etapa));
  end if;
  return new;
end;
$$;
create trigger projetos_registra_etapa before update of etapa on public.projetos
  for each row execute function public.projetos_registra_etapa();

-- ----------------------------------------------------------------------------
-- TAREFAS
-- ----------------------------------------------------------------------------
create table public.tarefas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  cliente_id uuid references public.clientes(id) on delete cascade,
  projeto_id uuid references public.projetos(id) on delete cascade,
  vencimento date,
  responsavel_id uuid references public.perfis(id) on delete set null,
  concluida_em timestamptz,
  criado_por uuid references public.perfis(id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index tarefas_abertas_idx on public.tarefas (vencimento) where concluida_em is null;
create trigger tarefas_atualizado_em before update on public.tarefas
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- DOCUMENTOS (checklist do processo + arquivo opcional no bucket "documentos")
-- ----------------------------------------------------------------------------
create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid references public.projetos(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete cascade,
  tipo text not null check (tipo in (
    -- proponente
    'rg_cpf', 'certidao_estado_civil', 'comprovante_residencia', 'comprovante_renda', 'ir',
    -- imóvel / projeto
    'matricula', 'iptu', 'alvara', 'projeto_aprovado', 'art_rrt_projeto', 'art_rrt_execucao',
    'memorial_descritivo', 'pci', 'pls', 'orcamento', 'cronograma',
    'outro'
  )),
  descricao text,
  status text not null default 'pendente' check (status in ('pendente', 'recebido', 'aprovado', 'dispensado')),
  validade date,
  storage_path text,           -- caminho no bucket "documentos"
  nome_arquivo text,
  tamanho_bytes bigint,
  enviado_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint documentos_tem_alvo check (cliente_id is not null or projeto_id is not null)
);
create index documentos_projeto_idx on public.documentos (projeto_id);
create index documentos_cliente_idx on public.documentos (cliente_id);
create trigger documentos_atualizado_em before update on public.documentos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- RLS: membros do escritório gerenciam todo o CRM
-- ----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['clientes', 'terrenos', 'responsaveis_tecnicos', 'projetos', 'interacoes', 'tarefas', 'documentos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Membros gerenciam %1$s" on public.%1$I for all to authenticated using (public.is_member()) with check (public.is_member())', t);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- STORAGE: bucket privado para os arquivos dos documentos
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('documentos', 'documentos', false)
on conflict (id) do nothing;

create policy "Membros leem arquivos de documentos" on storage.objects
  for select to authenticated using (bucket_id = 'documentos' and public.is_member());
create policy "Membros enviam arquivos de documentos" on storage.objects
  for insert to authenticated with check (bucket_id = 'documentos' and public.is_member());
create policy "Membros atualizam arquivos de documentos" on storage.objects
  for update to authenticated using (bucket_id = 'documentos' and public.is_member());
create policy "Membros removem arquivos de documentos" on storage.objects
  for delete to authenticated using (bucket_id = 'documentos' and public.is_member());
