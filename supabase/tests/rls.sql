-- Testes de RLS/regras. Cada bloco levanta exceção se algo estiver errado.
\set ON_ERROR_STOP 1
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'socio@x.com'),
  ('00000000-0000-0000-0000-00000000000b', 'colab@x.com'),
  ('00000000-0000-0000-0000-00000000000c', 'estranho@x.com');
insert into public.perfis (id, nome, email, role) values
  ('00000000-0000-0000-0000-00000000000a', 'Sócia', 'socio@x.com', 'socio'),
  ('00000000-0000-0000-0000-00000000000b', 'Colab', 'colab@x.com', 'colaborador');

-- 1) colaborador: CRM liberado, referência só leitura, não muda papel
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
insert into public.clientes (nome, cpf) values ('Fulano', '12345678901');
insert into public.projetos (cliente_id, valor_imovel_proposto)
  select id, 300000 from public.clientes where cpf = '12345678901';
update public.projetos set etapa = 'simulacao';
do $$ begin
  if (select count(*) from public.interacoes where tipo = 'etapa') <> 1 then raise exception 'histórico de etapa não registrado'; end if;
  if (select count(*) from public.servicos_pci) <> 20 then raise exception 'colaborador deveria ler 20 serviços'; end if;
  if (select count(*) from public.curvas_referencia) <> 9 then raise exception 'esperava 9 curvas'; end if;
end $$;
update public.servicos_pci set incidencia_max_pct = 50 where item = 1;  -- RLS: 0 linhas
do $$ begin
  if (select incidencia_max_pct from public.servicos_pci where item = 1) = 50 then raise exception 'colaborador alterou referência'; end if;
end $$;
do $$ begin
  begin
    update public.perfis set role = 'socio' where id = auth.uid();
    raise exception 'colaborador se promoveu a sócio';
  exception when raise_exception then
    if sqlerrm like 'colaborador se promoveu%' then raise; end if;
  end;
end $$;
insert into public.cub_sp (mes_ref, tipo, padrao, desonerado, valor_m2) values ('2026-10-01', 'R1', 'normal', true, 2602.34);

-- 2) usuário sem perfil não vê nada
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  if (select count(*) from public.clientes) <> 0 then raise exception 'estranho viu clientes'; end if;
  if (select count(*) from public.servicos_pci) <> 0 then raise exception 'estranho viu serviços'; end if;
end $$;

-- 3) sócio altera referência e papel
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
update public.parametros set bdi_padrao_pct = 22.5;
update public.perfis set role = 'socio' where email = 'colab@x.com';
do $$ begin
  if (select bdi_padrao_pct from public.parametros) <> 22.5 then raise exception 'sócio não alterou parâmetros'; end if;
  if (select role from public.perfis where email = 'colab@x.com') <> 'socio' then raise exception 'sócio não alterou papel'; end if;
end $$;

-- 4) orçamento com área gerada e cronograma
insert into public.orcamentos (projeto_id, mes_ref_cub, tipologia, padrao, desonerado, cub_valor_m2)
  select id, '2026-10-01', 'R1', 'normal', true, 2602.34 from public.projetos limit 1;
insert into public.orcamento_areas (orcamento_id, categoria, area_real_m2, coeficiente)
  select id, 'Varandas', 10, 0.75 from public.orcamentos;
insert into public.cronograma_etapas (orcamento_id, etapa, pct_acumulado)
  select id, 0, 0 from public.orcamentos;
do $$ begin
  if (select area_equivalente_m2 from public.orcamento_areas) <> 7.5 then raise exception 'área equivalente errada'; end if;
end $$;

-- 4b) regras da cartilha (migração 0005)
do $$ begin
  begin
    update public.projetos set finalidade = 'conclusao', linha_recurso = 'sbpe';
    raise exception 'conclusão aceitou SBPE';
  exception when check_violation then null; end;
  begin
    update public.projetos set linha_recurso = 'fgts', antecipacao = true;
    raise exception 'antecipação aceitou FGTS';
  exception when check_violation then null; end;
  update public.projetos set finalidade = 'conclusao', linha_recurso = 'fgts';
  if (select count(*) from public.tipos_documento) < 40 then raise exception 'tipos_documento não carregados'; end if;
  begin
    insert into public.documentos (projeto_id, tipo) select id, 'tipo_inexistente' from public.projetos limit 1;
    raise exception 'documento aceitou tipo inexistente';
  exception when foreign_key_violation then null; end;
end $$;
insert into public.documentos (projeto_id, tipo) select id, 'cno' from public.projetos limit 1;

-- 4c) cartilha v12 (migração 0006)
do $$ begin
  begin
    update public.projetos set finalidade = 'reforma_garantia', linha_recurso = 'fgts', antecipacao = false;
    raise exception 'reforma com garantia aceitou FGTS';
  exception when check_violation then null; end;
  update public.projetos set finalidade = 'reforma_garantia', linha_recurso = 'sbpe', antecipacao = true;
  if (select prazo_amortizacao_min_meses from public.parametros) <> 60 then raise exception 'prazo mínimo não é 60'; end if;
end $$;

-- 4d) formulários 2025/2026 (migração 0007)
update public.projetos set usa_eps = true, datec_validade = '2027-01-31';
do $$ begin
  if not exists (select 1 from public.tipos_documento where codigo = 'cihar') then raise exception 'tipo cihar ausente'; end if;
end $$;

-- 4e) CUB sem desoneração como padrão (migração 0008)
do $$ begin
  if (select cub_desonerado_padrao from public.parametros) then raise exception 'padrão deveria ser sem desoneração'; end if;
end $$;

-- 4f) fase 2 (migração 0009)
insert into public.honorarios (projeto_id, servico, valor, vencimento)
  select id, 'Projeto arquitetônico', 4000, current_date from public.projetos limit 1;
do $$ begin
  begin
    insert into public.documentos (projeto_id, tipo) select id, 'cno' from public.projetos limit 1;
    raise exception 'checklist aceitou documento duplicado';
  exception when unique_violation then null; end;
end $$;

-- 4g) fase 3: gravação atômica do orçamento (migração 0010)
do $$
declare o uuid;
begin
  select id into o from public.orcamentos limit 1;
  perform public.salvar_orcamento(o, jsonb_build_object(
    'mes_ref_cub', '2026-11-01', 'tipologia', 'R1', 'padrao', 'normal', 'desonerado', false, 'cub_valor_m2', 2701.42,
    'area_equivalente_m2', 132.32, 'custo_servicos', 357451.89, 'bdi_pct', 15, 'valor_bdi', 53617.78, 'custo_com_bdi', 411069.67,
    'total_adicionais', 18500, 'valor_terreno', 160000, 'custo_total_producao', 589569.67, 'custo_m2', 3425.6,
    'prazo_meses', 3, 'pct_pre_executado', 0, 'executor', 'construtora', 'valor_avaliacao', 650000,
    'areas', '[{"categoria":"Área privativa (padrão do CUB)","area_real_m2":120,"coeficiente":1},{"categoria":"Varandas","area_real_m2":14,"coeficiente":0.88}]'::jsonb,
    'itens', '[{"item":1,"percentual":2.5,"valor":8936.3},{"item":3,"percentual":97.5,"valor":348515.59}]'::jsonb,
    'adicionais', '[{"descricao":"Muro de divisa","valor":18500}]'::jsonb,
    'cronograma', '[0, 30, 70, 100]'::jsonb));
  if (select count(*) from public.orcamento_areas where orcamento_id = o) <> 2 then raise exception 'áreas não gravadas'; end if;
  if (select pct_acumulado from public.cronograma_etapas where orcamento_id = o and etapa = 3) <> 100 then raise exception 'cronograma não gravado'; end if;
  if (select area_equivalente_m2 from public.orcamento_areas where orcamento_id = o and categoria = 'Varandas') <> 12.32 then raise exception 'área equivalente errada'; end if;
  update public.orcamentos set status = 'finalizado' where id = o;
  begin
    perform public.salvar_orcamento(o, '{}'::jsonb);
    raise exception 'salvou orçamento finalizado';
  exception when raise_exception then
    if sqlerrm like 'salvou%' then raise; end if;
  end;
end $$;

-- 5) anon não vê nada
reset role;
set role anon;
do $$ begin
  if (select count(*) from public.perfis) <> 0 then raise exception 'anon viu perfis'; end if;
end $$;
reset role;
select 'RLS OK' as resultado;
