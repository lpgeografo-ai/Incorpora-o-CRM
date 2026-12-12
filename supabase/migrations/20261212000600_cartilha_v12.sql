-- ============================================================================
-- 0006 · CARTILHA CAIXA v12 (dez/2025) — ver docs/caixa/regras-cartilha.md, seção 0
-- Modalidade Reforma Casa com Garantia de Imóvel (SBPE), prazo mínimo de
-- amortização de 60 meses, parcela final mínima por modalidade, sistema
-- construtivo/pavimentos e documentos de fechamento da obra.
-- ============================================================================

alter table public.projetos drop constraint projetos_finalidade_check;
alter table public.projetos add constraint projetos_finalidade_check check (finalidade in (
  'aquisicao_terreno_construcao', 'construcao_terreno_proprio', 'conclusao', 'reforma', 'reforma_garantia'
));

-- Reforma Casa com Garantia de Imóvel só existe no SBPE e tem antecipação de 20%.
alter table public.projetos add constraint projetos_reforma_garantia_so_sbpe
  check (finalidade <> 'reforma_garantia' or linha_recurso = 'sbpe');
alter table public.projetos drop constraint projetos_antecipacao_so_sbpe;
alter table public.projetos add constraint projetos_antecipacao_so_sbpe
  check (not antecipacao or (linha_recurso = 'sbpe' and finalidade in (
    'aquisicao_terreno_construcao', 'construcao_terreno_proprio', 'reforma_garantia')));

-- Nº de pavimentos: define se LSF (> 2) ou painel com EPS (> 1) viram sistema inovador.
alter table public.projetos
  add column pavimentos smallint not null default 1 check (pavimentos between 1 and 4);

-- Parâmetros: prazo mínimo de amortização (v12) e última parcela por modalidade.
alter table public.parametros alter column prazo_amortizacao_min_meses set default 60;
update public.parametros set prazo_amortizacao_min_meses = 60 where prazo_amortizacao_min_meses = 120;
alter table public.parametros
  add column ultima_parcela_min_pct numeric(5,2) not null default 5,
  add column ultima_parcela_reforma_garantia_pct numeric(5,2) not null default 20,
  add column reforma_prazo_max_meses smallint not null default 6,
  add column reforma_prazo_max_repactuado_meses smallint not null default 9;

-- Documentos de fechamento da obra (anexo 01 da v12).
insert into public.tipos_documento (codigo, nome, grupo, validade_dias, ordem) values
  ('cnd_obra', 'CND da obra (Receita Federal, após aferição no SERO)', 'obra', null, 62),
  ('rae', 'RAE – Relatório de Acompanhamento da Evolução da Obra', 'obra', null, 66),
  ('selo_casa_azul', 'Documentação do Selo Casa Azul Uni', 'imovel', null, 36);
update public.tipos_documento set ordem = 63 where codigo = 'matricula_averbada';
