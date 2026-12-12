-- ============================================================================
-- 0001 · BASE — perfis da equipe, papéis (sócio/colaborador) e utilitários
-- Escritório único: não há multi-tenant. Quem tem perfil é "membro" e vê tudo;
-- só sócio gerencia equipe e tabelas de referência.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Atualiza a coluna atualizado_em em qualquer tabela que a tenha.
create or replace function public.set_atualizado_em()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- PERFIS (um por conta de login)
-- ----------------------------------------------------------------------------
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  role text not null default 'colaborador' check (role in ('socio', 'colaborador')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table public.perfis is 'Equipe do escritório. Criado pelo convite (Configurações) com a chave de serviço.';

create trigger perfis_atualizado_em before update on public.perfis
  for each row execute function public.set_atualizado_em();

-- Funções usadas nas policies (security definer para não recursar no RLS).
create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid());
$$;

create or replace function public.is_socio()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and role = 'socio');
$$;

-- Só sócio muda papel; ninguém muda o próprio id/e-mail por aqui.
create or replace function public.perfis_protege_campos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new; -- chave de serviço (convites, scripts)
  end if;
  if new.role is distinct from old.role and not public.is_socio() then
    raise exception 'Só sócios podem alterar o papel de um membro.';
  end if;
  if new.email is distinct from old.email then
    raise exception 'O e-mail de login não pode ser alterado por aqui.';
  end if;
  return new;
end;
$$;

create trigger perfis_protege_campos before update on public.perfis
  for each row execute function public.perfis_protege_campos();

alter table public.perfis enable row level security;

create policy "Membros veem a equipe" on public.perfis
  for select to authenticated using (public.is_member());
create policy "Membro edita o próprio perfil" on public.perfis
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Sócio edita perfis" on public.perfis
  for update to authenticated using (public.is_socio()) with check (public.is_socio());
-- insert/delete: só pela chave de serviço (convite).
