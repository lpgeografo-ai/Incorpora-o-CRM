# incorpora-o-CRM — Especificação do MVP

> Nome provisório. CRM + cálculo de custos de obra para financiamento Caixa (pessoa física).
> Uso interno: **um único escritório** (sem multi-tenant).

## 1. Contexto e decisões já tomadas

| Tema | Decisão |
|---|---|
| Metodologia de custo | **CUB/m²** (Sinduscon-SP), NBR 12721. SINAPI/composições ficam para depois. |
| Estado | **SP** apenas, por ora. |
| Modalidade | **Pessoa física**: Construção em Terreno Próprio e Aquisição de Terreno e Construção. |
| Usuários | Só o escritório do dono do projeto. |
| CUB | Guardar **com e sem desoneração**; o usuário escolhe por orçamento (com padrão configurável). |
| Base de código | Reaproveitar **lpgeografo-ai/eco-crm** (CRM) e **lpgeografo-ai/nivo** (auth, admin/portal, documentos, PDF, cron, Supabase/Vercel). Projeto novo e independente: não compartilha banco nem deploy com eles. |
| Stack | Next.js (mesma versão do Nivo, ler `node_modules/next/dist/docs/` antes de codar), Supabase, Vercel, Tailwind, @react-pdf/renderer. |

## 2. Documentos da Caixa (pesquisa)

- A antiga **PFUI foi substituída** pela **PCI – Proposta de Construção Individual** (Excel `.xlsb` com macros) e pela **PLS – Planilha de Levantamento de Serviços** (base das vistorias e liberação de parcelas). Ambas estão no mesmo arquivo: `docs/caixa/PCI-modelo-caixa.xlsb`.
- Assinada pelo RT de execução e pelo proponente.
- Cronograma: última etapa com **≥ 5%**; prazo limite (blogs citam 24 meses; o modelo tem até 24 etapas). Parcela liberada após vistoria de cada etapa.
- Dados extraídos do modelo: `docs/caixa/pci-referencias.json` e dump de todas as células em `docs/caixa/dump-celulas/`.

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
- Cadastro manual mensal no admin (+ import CSV). Cada orçamento congela o mês de referência.

## 4. Módulos do MVP

1. **CRM** (base eco-crm): clientes PF (dados pessoais, renda, contato), terrenos/imóveis, funil
   `Lead → Simulação → Documentação → Projeto aprovado → Orçamento/PCI → Análise Caixa → Contrato → Em obra → Concluído`,
   tarefas, histórico, checklist de documentos (matrícula, alvará, ARTs, projeto aprovado…).
2. **Tabela CUB-SP** (admin).
3. **Calculadora**: tipologia + padrão + áreas por categoria → **área equivalente** (coeficientes NBR 12721, editáveis) × CUB do mês (com/sem desoneração) + itens adicionais + BDI.
4. **Orçamento por etapas**: distribui o custo nos **20 serviços da PCI** com percentuais padrão por tipologia/padrão; valida cada um contra a faixa de incidência; versões.
5. **Cronograma físico-financeiro**: % acumulado por etapa (mês), sugerido a partir da curva de referência Normal do intervalo de valor; valida última etapa ≥ 5%, prazo, soma 100%.
6. **Documentos**: PDFs de orçamento, cronograma e memorial; depois exportação da PCI/PLS preenchida.
7. **(Fase 5) Medições**: acompanhamento via PLS, % executado, parcelas liberadas vs previstas, situação da obra.

## 5. Modelo de dados (rascunho)
`clientes`, `terrenos`, `projetos` (cliente, terreno, finalidade, tipologia, padrão, áreas, etapa do funil, RTs), `responsaveis_tecnicos`, `cub_sp` (mes_ref, tipo, padrao, desonerado, valor_m2), `coef_area_equivalente`, `servicos_pci` (20 itens + faixas), `percentuais_modelo` (tipologia × padrão × serviço), `orcamentos` (projeto, versão, mes_ref_cub, desonerado, bdi, totais), `orcamento_itens`, `orcamento_adicionais`, `cronograma_etapas` (orçamento, etapa, % acumulado), `tarefas`, `interacoes`, `documentos`, `medicoes` (fase 5).

## 6. Fases de entrega
1. Base do projeto (a partir de eco-crm/nivo): auth, layout, Supabase novo, deploy Vercel novo.
2. CRM + cadastro CUB-SP.
3. Calculadora + orçamento por etapas + cronograma + PDFs.
4. Exportação PCI/PLS (o `.xlsb` tem macros e proteção: avaliar gerar `.xlsx` equivalente ou preencher cópia do modelo).
5. Medições.

## 7. Mercado (referência)
Orçafascio e Sienge (genéricos, robustos); Canal da Engenharia (módulo que preenche a PCI, ~R$ 497); Lar Pontual (orçamento por EAP com BDI e cronograma); consultorias que vendem PCI pronta. **Nenhum une CRM + orçamento CUB + PCI no mesmo fluxo** — esse é o diferencial.
