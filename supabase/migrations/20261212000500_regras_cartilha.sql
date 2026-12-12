-- ============================================================================
-- 0005 · REGRAS DA CARTILHA CAIXA (v10, nov/2024) — ver docs/caixa/regras-cartilha.md
-- Linha de recurso, modalidade "conclusão", antecipação, sistema inovador,
-- pré-análise do terreno, valor de avaliação, executor/BDI máximo,
-- parâmetros do simulador e tipos de documento editáveis.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PROJETOS
-- ----------------------------------------------------------------------------
alter table public.projetos drop constraint projetos_finalidade_check;
alter table public.projetos add constraint projetos_finalidade_check check (finalidade in (
  'aquisicao_terreno_construcao', 'construcao_terreno_proprio', 'conclusao', 'reforma'
));

alter table public.projetos
  add column linha_recurso text not null default 'sbpe' check (linha_recurso in ('sbpe', 'fgts', 'mcmv')),
  add column antecipacao boolean not null default false,
  add column sistema_inovador boolean not null default false,
  add column valor_avaliacao numeric(14,2) check (valor_avaliacao is null or valor_avaliacao >= 0),
  -- { "urbana": "sim"|"nao"|null, "matricula": ..., "titular": ..., "via": ..., "agua": ...,
  --   "energia": ..., "iluminacao": ..., "esgoto": ..., "pluvial": ..., "contaminacao": ... }
  add column pre_analise jsonb not null default '{}'::jsonb;

comment on column public.projetos.linha_recurso is 'SBPE, FGTS ou FGTS/MCMV: muda prazos, antecipação e itens financiáveis (cartilha 2.2, 2.5, 2.7).';
comment on column public.projetos.valor_avaliacao is 'Valor de avaliação da Caixa (laudo). Custo total de produção não pode superá-lo (cartilha 3.6).';
comment on column public.projetos.pre_analise is 'Condições mínimas de garantia verificadas antes do projeto (cartilha 4.1, 4.2, 4.5).';

-- Conclusão só com FGTS; antecipação só no SBPE, em construção ou aquisição + construção.
alter table public.projetos add constraint projetos_conclusao_so_fgts
  check (finalidade <> 'conclusao' or linha_recurso in ('fgts', 'mcmv'));
alter table public.projetos add constraint projetos_antecipacao_so_sbpe
  check (not antecipacao or (linha_recurso = 'sbpe'
    and finalidade in ('aquisicao_terreno_construcao', 'construcao_terreno_proprio')));

-- ----------------------------------------------------------------------------
-- ORÇAMENTOS: quem executa (define o BDI máximo) e valor de avaliação congelado
-- ----------------------------------------------------------------------------
alter table public.orcamentos
  add column executor text not null default 'construtora' check (executor in ('construtora', 'autonomo')),
  add column valor_avaliacao numeric(14,2) check (valor_avaliacao is null or valor_avaliacao >= 0);

-- ----------------------------------------------------------------------------
-- PARÂMETROS (só sócio altera). Taxas ficam vazias até o escritório preencher.
-- ----------------------------------------------------------------------------
alter table public.parametros
  add column bdi_max_construtora_pct numeric(5,2) not null default 18,
  add column bdi_max_autonomo_pct numeric(5,2) not null default 6,
  add column comprometimento_renda_pct numeric(5,2) not null default 30,
  add column cota_max_pct numeric(5,2) not null default 80,
  add column prazo_amortizacao_min_meses smallint not null default 120,
  add column prazo_amortizacao_max_meses smallint not null default 420,
  add column idade_mais_prazos_max_meses smallint not null default 966,  -- 80 anos e 6 meses
  add column taxa_sbpe_aa numeric(6,3),
  add column taxa_fgts_aa numeric(6,3),
  add column taxa_mcmv_aa numeric(6,3);

-- ----------------------------------------------------------------------------
-- TIPOS DE DOCUMENTO (antes era um CHECK fixo em documentos.tipo)
-- As regras de quando cada um se aplica (modalidade, estado civil, cônjuge,
-- vendedor, sistema inovador) ficam no app; aqui ficam nome, grupo e validade.
-- ----------------------------------------------------------------------------
create table public.tipos_documento (
  codigo text primary key,
  nome text not null,
  grupo text not null check (grupo in ('proponente', 'conjuge', 'imovel', 'vendedor', 'inovador', 'obra')),
  validade_dias smallint,            -- preenche a validade ao marcar como recebido
  ordem smallint not null default 0,
  ativo boolean not null default true
);

insert into public.tipos_documento (codigo, nome, grupo, validade_dias, ordem) values
  ('rg_cpf', 'RG e CPF', 'proponente', null, 1),
  ('comprovante_residencia', 'Comprovante de residência', 'proponente', null, 2),
  ('comprovante_renda', 'Comprovantes de renda (3 últimos)', 'proponente', null, 3),
  ('ir', 'Declaração de IR + recibo', 'proponente', null, 4),
  ('ficha_cadastral', 'Ficha cadastral Caixa assinada', 'proponente', null, 5),
  ('extrato_fgts', 'Extrato do FGTS', 'proponente', null, 6),
  ('certidao_estado_civil', 'Certidão de estado civil', 'proponente', 30, 7),
  ('conjuge_rg_cpf', 'RG e CPF do cônjuge', 'conjuge', null, 10),
  ('conjuge_renda', 'Comprovantes de renda do cônjuge', 'conjuge', null, 11),
  ('conjuge_fgts', 'Extrato do FGTS do cônjuge', 'conjuge', null, 12),
  ('matricula', 'Matrícula atualizada (inteiro teor)', 'imovel', 30, 20),
  ('onus_reais', 'Certidão de ônus reais', 'imovel', 30, 21),
  ('iptu', 'IPTU (capa do carnê)', 'imovel', null, 22),
  ('projeto_aprovado', 'Projeto legal aprovado pela prefeitura', 'imovel', null, 23),
  ('estudo_preliminar', 'Estudo preliminar / projeto arquitetônico', 'imovel', null, 24),
  ('alvara', 'Alvará de construção', 'imovel', 365, 25),
  ('art_rrt_projeto', 'ART/RRT de projeto', 'imovel', null, 26),
  ('art_rrt_estrutural', 'ART/RRT do projeto estrutural', 'imovel', null, 27),
  ('art_rrt_eletrico', 'ART/RRT do projeto elétrico', 'imovel', null, 28),
  ('art_rrt_hidrossanitario', 'ART/RRT do projeto hidrossanitário', 'imovel', null, 29),
  ('art_rrt_impermeabilizacao', 'ART/RRT do projeto de impermeabilização', 'imovel', null, 30),
  ('art_rrt_execucao', 'ART/RRT/TRT de execução da obra', 'imovel', null, 31),
  ('memorial_descritivo', 'Memorial descritivo', 'imovel', null, 32),
  ('pci', 'PCI assinada (PDF + planilha)', 'imovel', null, 33),
  ('prm', 'PRM assinada (PDF + planilha)', 'imovel', null, 34),
  ('cno', 'CNO – Cadastro Nacional de Obras (até a 1ª liberação)', 'imovel', null, 35),
  ('vendedor_rg_cpf', 'RG e CPF do vendedor', 'vendedor', null, 40),
  ('vendedor_certidoes', 'Certidões pessoais do vendedor', 'vendedor', 30, 41),
  ('compromisso_compra_venda', 'Compromisso de compra e venda', 'vendedor', null, 42),
  ('datec', 'DATec válido (SiNAT/PBQP-H)', 'inovador', null, 50),
  ('mo41235', 'Termo de Ciência e Responsabilidade de Manutenção (MO41235)', 'inovador', null, 51),
  ('mo41234', 'Termo de Compromisso e Garantia (MO41234)', 'inovador', null, 52),
  ('cessao_tecnologia', 'Termo de cessão de tecnologia', 'inovador', null, 53),
  ('cat', 'CAT com 3 obras do mesmo sistema', 'inovador', null, 54),
  ('rce', 'RCE – Relatório de Comprovação de Experiência', 'inovador', null, 55),
  ('pls', 'PLS assinada + relatório fotográfico', 'obra', null, 60),
  ('habite_se', 'Habite-se', 'obra', null, 61),
  ('matricula_averbada', 'Matrícula com a construção averbada', 'obra', null, 62),
  ('orcamento', 'Orçamento', 'obra', null, 63),
  ('cronograma', 'Cronograma físico-financeiro', 'obra', null, 64),
  ('outro', 'Outro', 'obra', null, 99);

alter table public.documentos drop constraint documentos_tipo_check;
alter table public.documentos add constraint documentos_tipo_fk
  foreign key (tipo) references public.tipos_documento(codigo);

alter table public.tipos_documento enable row level security;
create policy "Membros leem tipos_documento" on public.tipos_documento
  for select to authenticated using (public.is_member());
create policy "Sócio altera tipos_documento" on public.tipos_documento
  for all to authenticated using (public.is_socio()) with check (public.is_socio());
