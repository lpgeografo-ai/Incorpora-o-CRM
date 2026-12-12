# Regras da Caixa para construção individual (PF)

Fonte: **Cartilha Habitação PF – Construção, Conclusão, Reforma e Ampliação de Unidades Habitacionais Isoladas**, Caixa, **versão 10, nov/2024** (`cartilha-habitacao-pf-v10-nov24.pdf`), e formulários oficiais PCI/PLS (nov/2024) e PRM/PLS (jul/2024).
Os números entre colchetes são as seções da cartilha. Antes de cada fase, conferir no site da Caixa se há versão mais nova.

> Regra de ouro para o sistema: tudo o que estiver aqui vira **parâmetro editável** ou **validação com mensagem citando a regra**, nunca número fixo escondido no código.

## 1. Modalidades [2.1]

| Modalidade | Formulário | Observações |
|---|---|---|
| Aquisição de terreno e construção | PCI | Terreno deve ser de **terceiros** [4.1] |
| Construção em terreno próprio | PCI | Terreno em nome de **todos os proponentes**, mesmo quem não compõe renda [4.1] |
| Conclusão | PCI | **Só FGTS**, obra com **mais de 70%** executada |
| Reforma com ou sem ampliação | **PRM** | Imóvel **quitado**; PRM não tem faixas de incidência por serviço; descreve intervenções por cômodo |

## 2. Linha de recurso: SBPE x FGTS (inclui MCMV)

| Regra | SBPE | FGTS / MCMV | Fonte |
|---|---|---|---|
| Prazo de obra | 2 a 24 meses (3 a 24 com antecipação) | 2 a 24 meses | [2.2] |
| Prorrogação máxima (repactuação) | até 30 meses | até 36 meses | [2.2] |
| Antecipação de recursos | Sim: até **20% do financiado, limitado ao valor do terreno**, entre a 1ª e a 2ª parcela; avisar na contratação | Não | [2.5 d] |
| Itens extras financiáveis | Piscina, quiosque/churrasqueira, telhado verde, ofurô, pergolado, parquinho, paisagismo, instalações de ar-condicionado, elevador, automação, fechaduras inteligentes, segurança | Não | [2.7.2] |
| Laje impermeabilizada sem telhas | Aceita | Não | [4.4] |
| Requisitos construtivos extras | — | Barra impermeável ≥ 1,50 m no box e sobre lavatório/pia/tanque; calçada de proteção ≥ 50 cm no perímetro; área de serviço externa coberta | [4.4] |

## 3. Financiamento [2.3, 2.5]
- Até **80%** do valor (depende da capacidade de pagamento e modalidade).
- Sistemas: **SAC** e **Price** (SFA/TP).
- Prazo de amortização: **120 a 420 meses**.
- **Idade do proponente mais velho + prazo de obra + prazo de amortização ≤ 80 anos e 6 meses.**
- A amortização começa **depois da conclusão e averbação** da obra. Durante a obra o cliente paga juros sobre o valor liberado, seguros **MIP** (por idade) e **DFI** (pelo valor da garantia) e tarifa de administração, quando houver.
- Não há valor complementar ao financiamento, mesmo com alteração de projeto [2.5].
- Liquidação antecipada na fase de obra: só com recursos próprios, sem FGTS [2.6].

## 4. Orçamento e viabilidade [3.5, 3.6]
- Orçamento sintético nos **20 macroitens** da PCI; fora da faixa de incidência exige **justificativa** (faixas em `pci-referencias.json`, conferidas com a PCI de nov/2024: iguais).
- O orçamento deve incluir **tudo** para o imóvel funcionar (acessos, escadas, rampas, guarda-corpos, contenções) e os serviços já executados; não separa recurso financiado de recurso próprio.
- **BDI máximo: 18% (construtora) e 6% (profissional autônomo).**
- Vidros = 0 quando a esquadria já inclui vidro; Coberturas = 0 com laje impermeabilizada sem telha; Forros = 0 com laje sem forro.
- Item 20 (Outros) é detalhado em **Serviços adicionais** (fundações especiais, aterros, contenções, piscina, equipamentos).
- **Viabilidade:** custo total de produção (terreno + obra) **≤ valor de avaliação** da Caixa; se maior, a proposta é inviável.

## 5. Cronograma [2.1, 3.8]
- Até 24 etapas mensais; **última etapa ≥ 5%** (construção e aquisição + construção).
- Etapa 0 = percentual pré-executado, com descrição das obras existentes.
- Curvas Lenta/Normal/Rápida por faixa de valor do imóvel: aba `Curvas_padrão` da PCI.

## 6. Documentos para análise técnica [7]

**Construção, conclusão, ampliação ou melhoria**
- PCI (ou PRM) preenchida pelo RT de execução, assinada por RT e proponente(s), em PDF **e** planilha (xlsb/xlsm).
- Projeto legal aprovado pela prefeitura (mais o arquitetônico se a aprovação for simplificada).
- Certidão de inteiro teor da matrícula, individualizada e atual.
- ART/RRT/TRT do projeto legal.
- ART/RRT/TRT dos projetos **estrutural, elétrico, hidrossanitário e impermeabilização**.
- ART/RRT/TRT de **execução** (atividade "execução/construção civil/edificação").
- **CNO** (Cadastro Nacional de Obras) até a liberação da 1ª parcela (isento para reforma sem ampliação).
- Alvará: recomendável na análise, **obrigatório para liberar parcelas**; manter vigente [3.2 d].

**Reforma/melhoria sem ampliação e sem alteração de estrutura:** estudo preliminar (NBR 16636), PRM, ART/RRT de execução, matrícula com ônus reais e ações reipersecutórias.

**Sistema construtivo inovador [3.3]:** DATec válido (SiNAT/PBQP-H), MO41235 (ciência e manutenção), MO41234 (compromisso e garantia), cessão de tecnologia (se o RT não for o detentor), CAT com 3 obras do mesmo sistema, RCE, ART/RRT arquitetônico e estrutural (se a inovação for estrutural). Madeira só é inovadora quando usada na vedação.

**Alteração de projeto:** projeto mostrando as alterações, Proposta de Alteração de Projeto/Especificação, ART/RRT do projeto alterado, matrícula atualizada. Alterações sempre para padrão **igual ou superior**, aprovadas **antes** de executar.

**Troca de RT de execução:** alvará atualizado, ART/RRT do novo RT, MO33377 assinado.

**Reprogramação de cronograma:** proposta de reformulação assinada e comprovante de pagamento das tarifas.

## 7. Condições do imóvel como garantia [4.1–4.5]
- Área urbana; moradia unifamiliar; não pode ser empreendimento nem multifamiliar.
- Regularizado em cartório, livre de ônus, matrícula individualizada e atualizada.
- Infraestrutura: água, esgoto (rede ou fossa + filtro/sumidouro), águas pluviais, energia, iluminação pública e via de acesso. **Via, água, energia e iluminação pública devem existir já na apresentação da proposta.** Poço exige outorga.
- Afastamentos (Código Civil): janelas, terraços e varandas paralelos à divisa a ≥ 1,50 m; perpendiculares a ≥ 0,75 m (exceções com elemento antidevassa). Paredes de divisa independentes, até o telhado.
- Aspectos construtivos: nível interno acima do externo; forro ou laje em todos os cômodos; todas as paredes revestidas; esquadrias em todos os vãos (**cobogó não substitui esquadria**); telha cerâmica/concreto ou equivalente (fibrocimento ≥ 6 mm ou metálica **só com laje**); energia individualizada com **≥ 4 circuitos, DR e circuito exclusivo do chuveiro**; água individualizada com **reservatório ≥ 500 L**.
- Inviabiliza: indício de contaminação; vícios aparentes (umidade, trincas, fundações solapadas, cupim, cobertura danificada).

## 8. Acompanhamento da obra [2.5, 6]
- Liberação por **reembolso**, **uma parcela por mês**, ciclo contado da **data de aniversário do contrato**; pedido com **PLS** assinada por cliente e RT de execução.
- Acompanhamento por marcos: **vistorias obrigatórias da Caixa aos 30% e aos 85%**; nas demais etapas vale o percentual declarado na PLS.
- **Última parcela (5%)** só depois de conclusão, adimplência e **averbação** da construção na matrícula.
- PLS: data do levantamento, reprogramação (sim/não), perguntas (condições mínimas, adesivo afixado, alvará válido com datas, projeto cumprido, prevenção de vícios), % por serviço, cronograma previsto x executado, situação da obra.
- **Relatório fotográfico: mínimo 12 fotos** coloridas, georreferenciadas e sem pessoas (6 nas fases preliminares/fundações). Obrigatórias: fachada frontal, laterais, fundos, logradouro/terreno, **adesivo de obra**, cada cômodo a partir da porta mostrando piso e paredes.
- **Adesivo de obra modelo CAIXA** obrigatório durante toda a obra.
- Repactuação de prazo e alteração de projeto: mínimo **6 fotos**.
- INSS e encargos da mão de obra são responsabilidade do cliente [2.1].

## 9. Tabela 1 – Parâmetros de mensuração (para a PLS) [p. 50]
Peso de cada subetapa dentro do macroitem, para medir o % executado sem "chute":

| Macroitem | Subetapas (peso) |
|---|---|
| Fundações | estaqueamento 60%, escavação 8%, sapatas/cintas/cortinas 20%, rebaixamento do lençol 8%, escoramento dos vizinhos 4% |
| Superestrutura / Alvenaria | 100%, proporcional ao nº de pavimentos |
| Esquadria de alumínio | contramarco 30%, folha 70% |
| Esquadria de madeira | aduela 35%, folha 60%, alizar 5% |
| Ferragens | dobradiça 20%, fechadura 70%, maçanetas e espelhos 10% |
| Cobertura | madeiramento 45%, telha 45%, arremates (rufos, calhas, tabeira) 10% |
| Impermeabilização | 100%, proporcional à área |
| Revestimento interno | chapisco 10%, emboço 20%, reboco (gesso) 70% |
| Revestimento externo | chapisco 20%, emboço alisado 80% |
| Azulejos | chapisco 5%, emboço 15%, assentamento 75%, rejuntamento 5% |
| Piso cerâmico/madeira | contrapiso 35%, piso 65% |
| Piso em carpete | contrapiso 50%, carpete 50% |
| Pintura interna | paredes e tetos 75%, esquadrias 15%, rodapé/corrimão/quadros 5%, áreas e poços 5% |
| Pintura interna (látex) | emassamento 60%, 1ª demão 20%, 2ª demão 20% |
| Pintura sobre madeira | seladora 40%, 1ª demão 30%, 2ª demão 30% |
| Pintura externa (látex acrílico) | seladora 20%, 1ª demão 40%, 2ª demão 40% |
| Pintura externa (cal) | 1ª demão 30%, 2ª demão 30%, 3ª demão 40% |
| Louças e metais (1 banheiro) | cozinha e área de serviço 45%, banheiro 55% |
| Louças e metais (2 banheiros) | cozinha e área de serviço 35%, banheiros 65% |
| Instalações elétricas | tubulação nas lajes 30%, tubulação nas alvenarias e caixas 30%, enfiação 20%, disjuntores/tomadas/interruptores 10%, entrada e quadros 10% |
| Água fria e quente | tubulação no piso 20%, tubulação na alvenaria 70%, caixa d'água 10% |
| Esgoto e pluviais | tubulação no piso 50%, tubulação na alvenaria 20%, caixas/fossa/sumidouro 30% |
| Gás | tubulação no piso 70%, tubulação na alvenaria 30% |

*Conferido com a página 50 da cartilha. Versão estruturada em `mensuracao-pls.json`.*
