-- ============================================================================
-- 0008 · DECISÃO DO ESCRITÓRIO (12/12/2026): orçamentos SEM desoneração
-- O CUB sem desoneração (19 tipos) vem da planilha mensal do Sinduscon-SP e é
-- importado automaticamente; o escritório não é associado do Sinduscon.
-- ============================================================================

alter table public.parametros alter column cub_desonerado_padrao set default false;
update public.parametros set cub_desonerado_padrao = false;

-- Registro das importações automáticas do CUB (rotina mensal da Fase 2).
create table public.cub_importacoes (
  id uuid primary key default gen_random_uuid(),
  executado_em timestamptz not null default now(),
  mes_ref date,
  origem_url text,
  status text not null check (status in ('importado', 'sem_novidade', 'falha')),
  tipos_importados smallint not null default 0,
  conferencia_r8n boolean,          -- R8-N da planilha bateu com o card da página?
  mensagem text
);
comment on table public.cub_importacoes is 'Log da importação mensal do CUB sem desoneração (planilha da série histórica do Sinduscon-SP).';

alter table public.cub_sp
  add column origem text not null default 'manual' check (origem in ('manual', 'automatica'));

alter table public.cub_importacoes enable row level security;
create policy "Membros leem cub_importacoes" on public.cub_importacoes
  for select to authenticated using (public.is_member());
-- escrita só pela chave de serviço (rotina agendada)
