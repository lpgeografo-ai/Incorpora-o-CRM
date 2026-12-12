# incorpora-o-CRM — Especificação do MVP

> Nome provisório. CRM + cálculo de custos de obra para financiamento Caixa (pessoa física).
> Uso interno: **um único escritório** (sem multi-tenant).

## 1. Contexto e decisões já tomadas

| Tema | Decisão |
|---|---|
| Metodologia de custo | **CUB/m²** (Sinduscon-SP), NBR 12721. SINAPI/composições ficam para depois. |
| Estado | **SP** apenas, por ora. |
| Modalidade | **Pessoa física**: Aquisição de Terreno e Construção, Construção em Terreno Próprio, Conclusão (só FGTS), Reforma com ou sem ampliação (PRM) e **Reforma Casa com Garantia de Imóvel** (só SBPE, desde 03/11/2025). |
| Linha de recurso | Cada projeto tem **SBPE, FGTS ou FGTS/MCMV**: muda prazos, antecipação, itens financiáveis e requisitos construtivos. |
| Papéis | **Sócio** (equipe, papéis, tabelas de referência e parâmetros) e **colaborador** (CRM, orçamentos, CUB mensal). |
| Regras da Caixa | Fonte: cartilha Habitação PF **v12 (dez/2025)**, que substitui a v10, resumida em [`caixa/regras-cartilha.md`](caixa/regras-cartilha.md). Toda regra vira parâmetro editável ou validação com mensagem que cita a regra. |
| Usuários | Só o escritório do dono do projeto. |
| CUB | O escritório orça **sem desoneração** (padrão). O sistema guarda as duas colunas, mas só a sem desoneração é importada automaticamente. Escritório **não é associado** do Sinduscon (sem acesso à área de associados). |
| Base de código | Reaproveitar **lpgeografo-ai/eco-crm** (CRM) e **lpgeografo-ai/nivo** (auth, admin/portal, documentos, PDF, cron, Supabase/Vercel). Projeto novo e independente: não compartilha banco nem deploy com eles. |
| Hospedagem | Supabase e Vercel em **conta própria** (e-mail novo, separado do Nivo e do eco-crm), nos planos gratuitos **durante a fase de organização interna, sem clientes**. Ao começar o uso comercial: Vercel **Pro** (o Hobby é só para uso não comercial) e reavaliar o Supabase (limite de 1 GB de arquivos). |
| Stack | Next.js (mesma versão do Nivo, ler `node_modules/next/dist/docs/` antes de codar), Supabase, Vercel, Tailwind, @react-pdf/renderer. |

## 2. Documentos da Caixa (pesquisa)

- A antiga **PFUI foi substituída** pela **PCI – Proposta de Construção Individual** (Excel `.xlsb` com macros) e pela **PLS – Planilha de Levantamento de Serviços** (base das vistorias e liberação de parcelas). Ambas estão no mesmo arquivo: `docs/caixa/PCI-modelo-caixa.xlsb`.
- Assinada pelo RT de execução e pelo proponente.
- Cronograma: última etapa com **≥ 5%**; prazo limite (blogs citam 24 meses; o modelo tem até 24 etapas). Parcela liberada após vistoria de cada etapa.
- Dados extraídos do modelo: `docs/caixa/pci-referencias.json` e dump de todas as células em `docs/caixa/dump-celulas/`.
- A PCI de nov/2024 enviada depois foi conferida: faixas de incidência e curvas **idênticas** às do modelo salvo.
- Reforma usa a **PRM – Proposta de Reforma e Melhoria** (`docs/caixa/PRM-modelo-caixa-mar26.xlsb`, mar/2026): memorial completo, ambientes antes/depois, alteração de área, 20 serviços validados **só pelo máximo** de incidência.
- PCI de jun/2025 conferida: igual ao modelo salvo (EPS, DATec, CIHAR, novos alertas da PLS e repactuação com evolução sugerida). Versões e novidades: `docs/caixa/regras-cartilha.md`, seção 10.
- Cartilha oficial: `docs/caixa/cartilha-habitacao-pf-v12-dez25.pdf` (a v12 cita campos novos no formulário de repactuação; conferir no site da Caixa se há PCI mais nova que a de nov/2024). Regras resumidas em `docs/caixa/regras-cartilha.md`; Tabela 1 de mensuração da PLS em `docs/caixa/mensuracao-pls.json`.

### 2.1 Estrutura da PCI (aba `Proposta_Constr_Individual`)
1. **Identificação**: proponente (nome, e-mail, CPF, telefone); RT do projeto (RTP) e RT da execução (RTE) com CAU/CREA/CFT, UF, CPF, contato; imóvel (endereço, bairro, CEP, município, UF, matrícula, ORI, coordenadas, construtora/CNPJ, finalidade: Aq.Terreno e Constr. / Constr.Terr.Próprio / Ampliação / Melhoria).
2. **Documentação**: matrícula, alvará (validade), ART/RRT/TRT projeto e execução (números), projeto legal aprovado, terreno próprio.
3. **Projeto**: área coberta padrão, área permeável, área acessória coberta, área construída total, área do terreno, valor proposto do terreno, valor proposto do imóvel, destinação, sistema construtivo (lista na aba `Lista`), DATec se inovador, Selo Casa Azul.
4. **Memorial descritivo** (listas fechadas na aba `Lista`): padrão de acabamento (Baixo/Normal/Alto), implantação, cobertura, teto, pavimentos, quartos, suítes, salas, vagas, acabamentos, louças e metais, revestimentos, esquadrias, água, esgoto (NBR 17076), drenagem, energia alternativa, água quente etc.
5. **Custos — 20 serviços com faixa de incidência aceitável** (validar no sistema; fora da faixa exige justificativa):

| # | Serviço | Mín % | Máx % |
|---|---|---|---|
| 1 | Barracão + lig. provisórias + projetos/aprovações | 1,13 | 3,97 |
| 2 | Infraestrutura | 3,07 | 7,43 |
| 3 | Supraestrutura | 12,17 | 17,67 |
| 4 | Paredes e painéis | 4,80 | 10,67 |
| 5 | Esquadrias | 4,16 | 13,27 |
| 6 | Vidros e plásticos | 0 | 2,45 |
| 7 | Coberturas | 0 | 12,94 |
| 8 | Impermeabilizações | 0 | 10,10 |
| 9 | Revestimentos internos | 6,81 | 9,32 |
| 10 | Forros | 0 | 2,18 |
| 11 | Revestimentos externos | 3,87 | 5,30 |
| 12 | Pinturas | 3,63 | 6,47 |
| 13 | Pisos | 8,41 | 11,51 |
| 14 | Acabamentos | 1,01 | 1,38 |
| 15 | Instalações elétricas e telefônicas | 3,75 | 4,85 |
| 16 | Instalações hidráulicas | 3,63 | 4,27 |
| 17 | Esgoto e águas pluviais | 3,65 | 4,30 |
| 18 | Louças e metais | 4,14 | 4,87 |
| 19 | Complementos (limpeza final) | 0,24 | 2,29 |
| 20 | Outros (detalhar em serviços adicionais) | 0 | 10,00 |

   Totais: custo total de serviços, BDI, custo com BDI, **serviços adicionais** (demolições, fundações especiais, contenções, elevadores, piscina…), valor do terreno, custo total de produção, custo/m², justificativas.
6. **Prazo e cronograma**: prazo em meses, % pré-executado (etapa 0), % acumulado proposto por etapa (até 24), comparado com **curvas de referência Lenta/Normal/Rápida** que dependem do intervalo de valor do imóvel (VA ≤ 264 mil; 264–500 mil; ≥ 500 mil) — aba `Curvas_padrão`.
7. Poligonal do terreno, fotos, observações, declarações e assinaturas.

### 2.2 PLS (aba `PLS`)
Mesma identificação + datas (contratação, início, término previsto, levantamento, repactuação), lista de serviços com incidência e % executado por item → % executado na obra, situação (adiantada / normal / em atenção / em risco / paralisada — regras na aba `Calculos_Cronograma`), relatório fotográfico (mín. 12 fotos georreferenciadas).

## 3. CUB-SP
- Fonte oficial: sindusconsp.com.br/servicos/cub (publicação mensal). Tabela por **tipo** (R1, PP4, R8, R16, PIS, RP1Q, CAL8, CSL8, CSL16, CAL16, GI) × **padrão** (Baixo/Normal/Alto) × **desoneração** (com/sem).
- Referência out/2026, com desoneração (republicação, conferir na fonte): R1 B 2.132,18 · N 2.602,34 · A 3.162,39; PP4 B 1.999,23 · N 2.477,84; R8 B 1.904,40 · N 2.169,74 · A 2.555,61.
- O CUB **não inclui**: terreno, fundações especiais, elevadores, instalações especiais, projetos, impostos/taxas, BDI, remuneração do construtor etc. (NBR 12721) → entram como itens adicionais.
- Cada orçamento congela o mês de referência.

### 3.1 Atualização automática (pesquisa em 12/12/2026)
- **Fonte única automatizável: Sinduscon-SP.** A CBIC (cub.org.br) não publica SP.
- Página `sindusconsp.com.br/servicos/cub/`: mostra no HTML (cards, sem tabela) só o **R8-N com e sem desoneração** e o mês.
- Planilha mensal (botão "Download da série histórica", `wp-content/uploads/AAAA/MM/Cub-Serie-Historica-<Mês>-<AA>.xlsx`): **19 tipos, só sem desoneração**, série desde 2007 (bloco GLOBAL). Ler o link do botão em vez de montar a URL.
- **Com desoneração**, só o R8-N é público. Como o escritório orça sem desoneração, essa coluna fica para cadastro manual eventual, sem lembrete.
- Rotina: cron da Vercel nos primeiros dias do mês → baixa a planilha → confere o R8-N com a página → grava em `cub_sp` com origem "automática" → registra em `cub_importacoes` (migração 0008) → aviso no painel; falha gera alerta e o cadastro manual continua disponível. Primeira carga: a série histórica inteira da mesma planilha.

## 4. Módulos do MVP

1. **CRM** (base eco-crm), validado no protótipo:
   - **Ficha do cliente**: dados pessoais, estado civil e regime de bens, composição de renda (cônjuge/2º proponente, FGTS, dependentes), projetos, tarefas e histórico.
   - **Funil** `Lead → Simulação → Documentação → Projeto aprovado → Orçamento/PCI → Análise Caixa → Contrato → Em obra → Concluído` (+ Cancelado com motivo), com responsável, **próximo passo com data**, dias parado e filtros.
   - **Pré-análise do terreno** (condições de garantia da cartilha 4.1, 4.2, 4.5) antes de investir em projeto.
   - **Simulador de financiamento**: SAC/Price, limite pela renda (comprometimento), pela cota e pela necessidade; idade + prazo de obra + amortização (60 a 420 meses) ≤ 80 anos e 6 meses; taxa por linha; encargo estimado na fase de obra.
   - **Sistema construtivo + pavimentos + pergunta de EPS** com detecção automática de "inovador" (solo-cimento estrutural, LSF acima de 2 pavimentos, EPS fora da NBR 17073, fôrmas incorporadas etc.), dados do DATec (nome, nº, validade, detentor) e documentação complementar, incluindo a manifestação da CIHAR.
   - **Checklist de documentos** gerado pela modalidade, estado civil, cônjuge, vendedor e sistema inovador (lista oficial da cartilha, seção 7), com status, validade automática e alertas.
   - **Tarefas automáticas por etapa** (pré-análise, lista de documentos, cobrança da Caixa, ART/alvará/assinatura, adesivo, CNO, PLS mensal, habite-se e averbação).
   - **Honorários e recebíveis** do escritório por projeto (base: propostas/parcelas do eco-crm).
2. **Tabela CUB-SP** (admin).
3. **Calculadora**: tipologia + padrão + áreas por categoria → **área equivalente** (coeficientes NBR 12721, editáveis) × CUB do mês (com/sem desoneração) + itens adicionais + BDI.
   - **BDI máximo: 18% (construtora) / 6% (autônomo)**; calculadora de BDI por componentes, fórmula ((1+AC+AL+SRG)(1+DF)(1+L))/(1−tributos) − 1 (estrutura da planilha de BDI da Sienge).
   - Lembrete de itens fora do CUB que costumam ser esquecidos (fundações especiais, equipamentos, muros, calçadas, paisagismo, piscina), como na planilha de orçamento paramétrico.
   - **Viabilidade**: custo total de produção ≤ valor de avaliação.
   - Itens só financiáveis no SBPE (piscina, elevador, automação…) bloqueados nas linhas FGTS/MCMV.
4. **Orçamento por etapas**: distribui o custo nos **20 serviços da PCI** com percentuais padrão por tipologia/padrão; valida cada um contra a faixa de incidência; versões.
5. **Cronograma físico-financeiro**: % acumulado por etapa (mês), sugerido a partir da curva de referência Normal do intervalo de valor; valida última etapa ≥ 5% (≥ 20% na Reforma Casa com Garantia), prazo (construção 2 a 24 meses, 3 com antecipação; reforma até 6), soma 100%.
   - Evolução (ideia da planilha de planejamento Sienge): **distribuir cada um dos 20 serviços nos meses** e derivar a curva, comparando com Lenta/Normal/Rápida.
6. **Documentos**: PDFs de orçamento, cronograma e memorial; depois exportação da PCI/PLS preenchida.
7. **(Fase 5) Medições**: alertas como os da PLS oficial (etapa acima da evolução típica mensal; 3 etapas seguidas abaixo da referência; situação contra a curva de referência e contra o cronograma proposto); repactuação com evolução sugerida pela velocidade real; PLS mensal pela data de aniversário do contrato; % executado por serviço calculado pela **Tabela 1 de mensuração** (subetapas marcadas); roteiro das 12 fotos obrigatórias; perguntas da PLS (adesivo, alvará válido, condições mínimas); vistorias da Caixa aos 30% e 85%; previsto x executado e situação da obra (regras da aba `Calculos_Cronograma`); repactuação de prazo (limite 30/36 meses; penúltima etapa ≤ 95%) e alteração de projeto (6 fotos, de preferência antes de 30%); **fechamento**: CNO em até 30 dias do início, aferição no SERO, CND da obra, habite-se e averbação, que libera a última parcela (Reforma Casa com Garantia: vistoria final com RAE, sem averbação).

## 5. Modelo de dados

Implementado em `supabase/migrations/` (0007 formulários PCI jun/2025 e PRM mar/2026: EPS, DATec, ambientes da reforma, CIHAR; 0006 cartilha v12: Reforma Casa com Garantia, pavimentos, prazo mínimo de 60 meses, parcela final por modalidade, CND/RAE; 0001 base, 0002 CRM, 0003 orçamento, 0004 carga PCI, 0005 regras da cartilha: linha de recurso, conclusão/reforma, antecipação, sistema inovador, pré-análise, valor de avaliação, executor, parâmetros do simulador e `tipos_documento`). Rascunho original:
`clientes`, `terrenos`, `projetos` (cliente, terreno, finalidade, tipologia, padrão, áreas, etapa do funil, RTs), `responsaveis_tecnicos`, `cub_sp` (mes_ref, tipo, padrao, desonerado, valor_m2), `coef_area_equivalente`, `servicos_pci` (20 itens + faixas), `percentuais_modelo` (tipologia × padrão × serviço), `orcamentos` (projeto, versão, mes_ref_cub, desonerado, bdi, totais), `orcamento_itens`, `orcamento_adicionais`, `cronograma_etapas` (orçamento, etapa, % acumulado), `tarefas`, `interacoes`, `documentos`, `medicoes` (fase 5).

## 6. Fases de entrega
1. **Base do projeto** (feita, branch `claude/fase-1-base`): Next 16 + Supabase auth, layout, migrações e testes de RLS. Falta criar Supabase e Vercel novos.
2. **CRM completo** (código pronto na branch, falta testar com o Supabase real): ficha do cliente, funil com próximo passo e filtros, pré-análise, simulador, checklist de documentos com envio de arquivos, tarefas automáticas por etapa, honorários e financeiro, painel de atenção, parâmetros e RTs; CUB-SP com importação automática (rota `/api/cron/cub`, dias 1 a 12 de cada mês). Regras de domínio em `lib/dominio/` e leitura do CUB em `lib/cub/`, com testes (`npm test`).
3. **Orçamento** (código pronto na branch, falta testar com o Supabase real): orçamentos versionados por projeto (rascunho → finalizado → substituído; editar só o rascunho, "nova versão" copia a última). Editor em 3 abas: custo pelo CUB (mês, tipologia, padrão, CUB congelado; áreas com coeficientes da NBR 12721; executor e teto de BDI; calculadora de BDI por componentes; terreno, valor de avaliação e serviços adicionais com aviso dos itens só SBPE), 20 serviços com a faixa da PCI (só o máximo na PRM) e justificativa obrigatória fora da faixa, e cronograma (prazo, pré-executado, sugestão pela curva Normal e gráfico contra as curvas Lenta/Normal/Rápida da faixa de VA). O servidor recalcula os totais e grava tudo de uma vez (`salvar_orcamento`, migração 0010); finalizar exige zero erros e grava o valor de avaliação no projeto. PDF do orçamento em `/orcamentos/[id]/pdf`. Aba "Orçamento e técnica" no projeto: versões e conferência técnica (cartilha 4.3/4.4). Ficam para depois: cronograma por serviço e PDFs de memorial e simulação.
4. **Exportação PCI/PRM/PLS** (o `.xlsb` tem macros e proteção: avaliar gerar `.xlsx` equivalente ou preencher cópia do modelo).
5. **Medições** (ver módulo 7).

Protótipo navegável para validar a interface: artifact "Protótipo incorpora-o-CRM" (dados de exemplo, não é o sistema real).

## 7. Materiais de referência analisados
- **Sienge – Orçamento de obra 4.0**: composição do BDI por componente e separação mão de obra × material (base SINAPI) → calculadora de BDI e, no futuro, estimativa de INSS da obra.
- **Sienge – Planejamento de obra**: EAP por grupos de serviço com cronograma mensal → cronograma por serviço.
- **Sienge – Checklist de revisão de orçamento**: roteiro de revisão por curva ABC → usar na alteração de projeto.
- **Sienge – Viabilidade econômica** (VPL/TIR): voltada a incorporação, fora do escopo PF.
- **Sienge – Cálculo de BDI 2.0**: custos indiretos (administração central e local, despesas financeiras, pós-obra, risco) + impostos, lucro, seguro e reserva → base da calculadora de BDI (com o teto da Caixa).
- **Orçamento paramétrico e Custos por etapa (CUB)**: confirmam o método área equivalente × CUB + itens não inclusos, e a distribuição por etapa com a **média das faixas ajustada para 100%** (mesmo método dos percentuais padrão do protótipo). A tabela de honorários de projeto em R$/m² (mar/2023) pode servir de referência para sugerir honorários, se atualizada.
- **Sienge – Orçamento 3.0**: versão anterior da 4.0, sem novidade.
Arquivos da Sienge não foram versionados (material de terceiros).

## 8. Mercado (referência)
Orçafascio e Sienge (genéricos, robustos); Canal da Engenharia (módulo que preenche a PCI, ~R$ 497); Lar Pontual (orçamento por EAP com BDI e cronograma); consultorias que vendem PCI pronta. **Nenhum une CRM + orçamento CUB + PCI no mesmo fluxo** — esse é o diferencial.
