# Template de pré-registro — NeuroSound

Documento para congelar **antes** da coleta. Preencha, salve uma cópia com data e
hash (ou submeta ao OSF) e não edite o arquivo original depois de ver os dados.
Alterações vão em um **adendo datado**, com justificativa.

> Este template é uma adaptação para um piloto acústico. Ele não substitui a
> aprovação de um CEP/CONEP quando houver seres humanos, nem a orientação de um
> estatístico. O mapeamento CONSORT-piloto está na seção 12.

---

## 1. Identificação

| Campo | Preenchimento |
|---|---|
| Título provisório | |
| Pesquisador responsável | |
| Instituição / grupo | |
| Contato | |
| Versão do NeuroSound | `1.2.0` (ou commit exato) |
| SHA-256 do worklet (`dspVersion`) | |
| Data do pré-registro | |
| Registro público (OSF/ClinicalTrials) | |
| Aprovação ética (CEP/CONEP) | |

---

## 2. Pergunta e hipótese

**Pergunta.** Em [população], o estímulo [preset/modo] altera [desfecho primário] em
comparação com [condição controle], dentro do mesmo participante?

**H1 (primária).** A condição ativa produz [direção esperada] em [desfecho primário]
superior à sham.

**H0.** Não há diferença entre ativa e sham.

**Hipóteses secundárias (exploratórias).**

- [ ] [desfecho secundário 1]
- [ ] [desfecho secundário 2]

**O que falsificaria a hipótese.** Ausência de efeito com IC de 95% inteiramente dentro
de ±[margem] (equivalência prática), ou efeito na direção oposta. Nesse caso, o
resultado é esse — não se “ajusta até dar significativo”.

---

## 3. Desenho

| Item | Definição |
|---|---|
| Delineamento | [within-subject / between-subject / crossover] |
| Condições | [ativa / sham / silêncio] |
| Preset e modo | [ex.: Foco, monaural, 40 Hz] |
| Duração por sessão | [ex.: 20 min] |
| Nº de sessões por participante | |
| Intervalo entre sessões | [ex.: ≥ 24 h] |
| Ordem | [contrabalanceada / fixa / sorteada] |
| Exposição prévia | [10 min antes / apenas durante / não se aplica] |
| Local | [laboratório / remoto / híbrido] |

**Justificativa do controle.** O sham escolhido é [silencioso / destoante] porque
[razão]. O que ele **não** iguala: [ex.: o participante pode notar ausência de
batimento].

---

## 4. Participantes

| Item | Definição |
|---|---|
| População | |
| Critérios de inclusão | |
| Critérios de exclusão | [perda auditiva, zumbido ativo, epilepsia fotossensível, gestação, implante coclear, marca-passo, ...] |
| Tamanho amostral | |
| Cálculo do n | [efeito assumido, α, poder, correção] |
| Recrutamento | |
| Consentimento | [TCLE anexo] |

**Poder.** Para detectar d_z = [valor] com α = [0,05] bilateral e poder de [80%],
o n necessário é aproximadamente [n]. Abaixo de ~20, trate como piloto descritivo.

---

## 5. Desfechos

| Desfecho | Instrumento | Papel | Quando |
|---|---|---|---|
| [primário] | | **primário** | |
| [secundário] | | secundário | |
| [exploratório] | | exploratório | |
| Cegamento | palpite de condição (ativa/sham/não sei) | método | pós-sessão, antes de revelar |
| Percepção do batimento | “ouviu o batimento?” (sim/não/não sei) | método | pós-sessão |

**Desfecho primário único.** [Nomeie um e apenas um.]

**Como será medido.** [Tarefa, número de tentativas, janela, correção de acertos ao
acaso, tratamento de dados faltantes.]

---

## 6. Cegamento e fones

- **Alocação:** [sorteio do app em blocos de 2 / lista externa / outro].
- **Quem sabe a condição:** [experimentador / participante / ninguém].
- **Revelação:** somente após o palpite e o preenchimento do resultado.
- **Fones:** confirmação e teste L/R em **cada** sessão; registrar `headphones`.
- **Índice de Bang:** `BI = (corretos − errados) / respostas`, com “não sei” = 0;
  apenas sessões `blind=true`. Reportar por condição e como descritivo.
- **Critério de alerta:** se > [70%] dos participantes acertarem a condição e o BI se
  afastar de 0, discutir falha de cegamento. Não remover sessões para “corrigir”.

---

## 7. Análise estatística

1. **Primária:** [modelo misto / t pareado / ANOVA de medidas repetidas], com
   [efeito fixo] e [intercepto aleatório].
2. **Efeito:** d_z de Cohen com IC bootstrap de [10.000] reamostragens, semente [42].
3. **Secundárias:** correção de Holm–Bonferroni.
4. **Equivalência:** IC de 95% inteiramente dentro de ±[0,2] → equivalência prática.
5. **Cegamento:** índice de Bang por condição, com contagem de corretos/errados/não sei.
6. **Dados faltantes:** [exclusão completa / imputação / modelo misto].
7. **Outliers:** regra definida **antes**; sem exclusão post hoc.
8. **Software:** `scripts/analyze_sessions.py` (versão/commit) + [R/Python].
9. **Multiverso:** se houver mais de uma análise plausível, pré-especifique qual é a
   primária e reporte as demais como exploratórias.

**Não fazer:** p-hacking, troca de desfecho após ver os dados, “tendência marginal”,
exclusão de sessões sem critério, ajuste do sham depois do resultado.

---

## 8. Controles e confundidores

Registrar e, quando possível, padronizar:

- [ ] sono da noite anterior (horas);
- [ ] cafeína nas 4 h anteriores (sim/não, mg);
- [ ] hora do dia;
- [ ] volume percebido / calibração subjetiva;
- [ ] expectativa prévia (0–10);
- [ ] ambiente (ruído, temperatura, interrupções);
- [ ] versão do navegador e do sistema;
- [ ] `dspVersion` e resultado do diagnóstico (16/16).

---

## 9. Segurança e critérios de parada

- Volume inicial baixo; o app **não** mede SPL.
- Encerrar diante de dor, zumbido, tontura, náusea ou desconforto.
- Sessão máxima de [30] min contínuos.
- Registrar eventos adversos em formulário padronizado.
- Critério de parada do estudo: [ex.: evento adverso grave / falha de cegamento
  generalizada / impossibilidade técnica].

---

## 10. Ética e dados

- [ ] TCLE aprovado.
- [ ] Aprovação CEP/CONEP (quando aplicável).
- [ ] Dados pessoais minimizados; códigos em vez de nomes.
- [ ] `localStorage` tratado como dado não criptografado.
- [ ] Backup fora do navegador; retenção definida.
- [ ] Compartilhamento: [dados agregados / CSV anonimizado / não compartilhado].
- [ ] Conflito de interesse: [nenhum / descrever].

---

## 11. Desvios e adendos

| Data | Desvio | Motivo | Impacto na análise |
|---|---|---|---|
| | | | |

Nenhum desvio deve ser incorporado silenciosamente ao plano original.

---

## 12. Mapeamento CONSORT-piloto

Base: Eldridge et al. (2016), extensão do CONSORT 2010 para estudos-piloto e de
viabilidade. Nem todo item se aplica a um piloto de app; marque o que se aplica.

| Item CONSORT-piloto | Onde responder neste template |
|---|---|
| Título e resumo identificando piloto | §1 |
| Contexto e objetivo | §2 |
| Métodos: desenho | §3 |
| Participantes e critérios | §4 |
| Intervenções (ativa e controle) | §3, §6 |
| Desfechos | §5 |
| Tamanho amostral e viabilidade | §4 |
| Cegamento | §6 |
| Métodos estatísticos | §7 |
| Resultados: fluxo de participantes | relatório |
| Resultados: recrutamento e linha de base | relatório |
| Resultados: números analisados | relatório |
| Resultados: desfechos e estimativas | relatório |
| Eventos adversos | §9, relatório |
| Discussão: limitações e generalização | relatório |
| Registro e protocolo | §1, este documento |
| Financiamento e conflitos | §10 |

Como o piloto não é um ensaio confirmatório, o relatório deve dizer **“piloto”** no
título e evitar linguagem de eficácia.

---

## 13. Checklist de congelamento

- [ ] Hipótese e desfecho primário escritos antes da coleta.
- [ ] n e regra de parada definidos.
- [ ] Condições, ordem e cegamento definidos.
- [ ] Pergunta de palpite e de batimento no roteiro.
- [ ] Confirmação de fones/teste L/R em cada sessão.
- [ ] Plano de análise escrito e script testado com dados fictícios.
- [ ] Índice de Bang incluído como desfecho de método.
- [ ] Template salvo com data/hash ou submetido ao OSF.
- [ ] TCLE e ética resolvidos.
- [ ] `dspVersion` e diagnóstico 16/16 registrados.

---

Leituras e limites: [`REFERENCES.md`](REFERENCES.md) · Desenho do estudo:
[`VALIDATION-PROTOCOL.md`](VALIDATION-PROTOCOL.md) · Uso do app: [`HELP.md`](HELP.md).
