-- ============================================================================
-- 0009 · FASE 2 (CRM) — campos validados no protótipo
-- Próximo passo, simulação salva, tarefas automáticas, honorários e
-- checklist de documentos sem duplicidade.
-- ============================================================================

alter table public.projetos
  add column proximo_passo text,
  add column proximo_passo_em date,
  add column simulacao jsonb not null default '{}'::jsonb;   -- última simulação (entradas + resultado)

comment on column public.projetos.proximo_passo is 'O que precisa acontecer a seguir. Sem próximo passo ou atrasado aparece no painel.';

-- Ficha do cliente (composição de renda, como no protótipo)
alter table public.clientes
  add column regime_bens text check (regime_bens in ('comunhao_parcial', 'comunhao_universal', 'separacao_total', 'participacao_final')),
  add column fgts_saldo numeric(12,2) check (fgts_saldo is null or fgts_saldo >= 0),
  add column dependentes smallint not null default 0 check (dependentes >= 0),
  add column conjuge_nascimento date,
  add column conjuge_fgts_saldo numeric(12,2) check (conjuge_fgts_saldo is null or conjuge_fgts_saldo >= 0);

alter table public.tarefas
  add column automatica boolean not null default false;      -- criada pela mudança de etapa

-- Um item de checklist por tipo de documento e projeto ("outro" pode repetir).
create unique index documentos_checklist_unico on public.documentos (projeto_id, tipo)
  where projeto_id is not null and tipo <> 'outro';

-- ----------------------------------------------------------------------------
-- HONORÁRIOS DO ESCRITÓRIO (parcelas a receber por projeto)
-- ----------------------------------------------------------------------------
create table public.honorarios (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  servico text not null,               -- Projeto arquitetônico, Aprovação, Orçamento e PCI, RT de execução…
  parcela smallint not null default 1 check (parcela >= 1),
  total_parcelas smallint not null default 1 check (total_parcelas >= 1),
  valor numeric(12,2) not null check (valor > 0),
  vencimento date not null,
  recebido_em date,
  observacao text,
  criado_por uuid references public.perfis(id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (parcela <= total_parcelas)
);
create index honorarios_projeto_idx on public.honorarios (projeto_id);
create index honorarios_abertos_idx on public.honorarios (vencimento) where recebido_em is null;
create trigger honorarios_atualizado_em before update on public.honorarios
  for each row execute function public.set_atualizado_em();

alter table public.honorarios enable row level security;
create policy "Membros gerenciam honorarios" on public.honorarios
  for all to authenticated using (public.is_member()) with check (public.is_member());
