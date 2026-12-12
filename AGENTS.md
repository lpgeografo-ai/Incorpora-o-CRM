<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# incorpora-o-CRM — convenções

- Leia `docs/ESPECIFICACAO.md` antes de mudar o modelo de dados ou os cálculos.
- Next 16: o arquivo de interceptação é `proxy.ts` (não `middleware.ts`); `cookies()`/`params` são assíncronos.
- Cores só pelos tokens de `app/globals.css` (`bg-accent`, `text-ink-soft`…). Paleta neutra provisória.
- Escrita no banco por Server Actions em `lib/actions/`; `lib/supabase/admin.ts` (chave de serviço) só no servidor.
- Banco: nova mudança = nova migração em `supabase/migrations/` (nunca editar uma já aplicada). Teste com `npm run test:db`.
- A carga de referência (0004) é gerada: `npm run seed:pci`.
- Projeto independente do eco-crm e do Nivo: não compartilha banco nem deploy.
