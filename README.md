# incorpora-o-CRM

CRM + cálculo de custos de obra (CUB-SP) para financiamento Caixa — pessoa física.
Nome do produto ainda provisório. Uso interno de um único escritório.

- Especificação do MVP: [`docs/ESPECIFICACAO.md`](docs/ESPECIFICACAO.md)
- Modelo oficial PCI/PLS da Caixa e dados extraídos: [`docs/caixa/`](docs/caixa/)

## Stack

Next.js 16.3 (App Router, `proxy.ts`), React 19, TypeScript, Tailwind 4, Supabase (Postgres + Auth + Storage), Vercel.
Base reaproveitada do Nivo (auth, layout, keepalive) e do eco-crm (papéis sócio/colaborador, convite, RLS `is_member()`).

## Estrutura

```
app/
  login/ recuperar-senha/ definir-senha/ auth/callback/   telas sem login
  (app)/                    tudo com login (layout + sidebar)
    painel/ clientes/ projetos/ orcamentos/ cub/ configuracoes/
  api/keepalive/            ping diário (cron da Vercel) para o Supabase não pausar
  _components/              kit de UI
lib/
  supabase/                 clientes browser/servidor/admin + sessão no proxy
  actions/                  Server Actions (escrita no banco)
  perfil.ts                 exigirPerfil() / exigirSocio()
supabase/
  migrations/               0001 base · 0002 CRM · 0003 orçamento · 0004 carga de referência PCI
  tests/                    shim do Supabase + testes de RLS (npm run test:db)
scripts/                    gerar-seed-pci.mjs, testar-migracoes.sh
```

## Papéis

- **Sócio**: tudo, inclusive convidar pessoas, mudar papéis e editar tabelas de referência (serviços PCI, curvas, coeficientes NBR, parâmetros).
- **Colaborador**: todo o CRM, orçamentos e cadastro mensal do CUB.

## Configuração (projeto Supabase e Vercel NOVOS)

1. **Supabase**: crie um projeto. Rode, em ordem, os arquivos de `supabase/migrations/` no SQL Editor (ou `supabase db push` com a CLI).
2. **Auth → URL Configuration**: Site URL = URL do app; adicione `<URL do app>/auth/callback` em Redirect URLs.
3. **Primeiro sócio**: em Authentication → Users → *Add user*, crie seu usuário com e-mail e senha. Depois, no SQL Editor:
   ```sql
   insert into public.perfis (id, nome, email, role)
   select id, 'Seu Nome', email, 'socio' from auth.users where email = 'voce@exemplo.com';
   ```
4. **Variáveis** (`.env.local` local e na Vercel): ver `.env.local.example`.
5. **Vercel**: importe o repositório, configure as variáveis e faça o deploy. O cron de `vercel.json` chama `/api/keepalive` uma vez por dia.

## Desenvolvimento

```bash
npm install
cp .env.local.example .env.local   # preencha
npm run dev
npm run lint && npm run typecheck && npm run build
npm run test:db                    # migrações + RLS num Postgres local (não root)
```
