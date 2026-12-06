# Referências e o que cada estudo sustenta

Lista curada para as decisões do NeuroSound. **Não** é uma revisão sistemática e não
substitui leitura crítica do artigo original. O objetivo é separar três coisas que
costumam ser misturadas:

1. o que foi **medido** (ex.: ASSR de 40 Hz);
2. o que foi **observado em grupo** (ex.: meta-análise com efeito médio);
3. o que o app **pode ou não afirmar** (ex.: “não é tratamento”).

> Regra prática: nenhum item abaixo autoriza o app a prometer foco, memória, sono ou
> cura. A literatura permite **testar hipóteses**, não confirmar resultados.

---

## 1. Tabela principal

| Estudo | Desenho | Achado principal | O que **não** sustenta | Uso no NeuroSound |
|---|---|---|---|---|
| **Oster (1973)** — *Auditory beats in the brain* | Revisão + experimentos psicofísicos | Batimento binaural é percebido aproximadamente entre 1 e 30 Hz; acima disso, a sensação muda. | Não mede efeito cognitivo nem entrainment cortical. | Origem do guardrail de Δf > 30 Hz no modo binatural. |
| **Schwarz & Taylor (2005)** — *Human auditory steady state responses to binaural and monaural beats* | EEG em humanos | ASSR de 40 Hz existe para batimento binaural com portadora de ~400 Hz; é menor que o monaural e fica indetectável em portadoras muito altas (~3 kHz). | Não mostra que 40 Hz “melhora” cognição. | Justifica o preset Foco em **monaural** e portadoras baixas. |
| **Garcia-Argibay, Santed & Reales (2019)** — meta-análise | 22 estudos, 35 tamanhos de efeito | Efeito médio global g = 0,45 em cognição, ansiedade e dor; exposição **antes** da tarefa (ou antes e durante) parece superior; mascarar com ruído não é necessário. | Alta heterogeneidade; não prevê resposta individual; muitos estudos pequenos. | Selo “Evidência limitada” para Fluxo/Calma; nota sobre exposição prévia no protocolo. |
| **Ingendoh, Posny & Heine (2023)** — revisão sistemática | 14 estudos de EEG | 5 a favor de arrastamento, 8 contra, 1 misto. A hipótese de entrainment não é consenso. | Não prova que o batimento “sincroniza” o cérebro. | Selo conservador em todos os presets; texto “inspirado no modelo”, não “reproduz”. |
| **Fatima, Zaidi & Sundus (2026)** — revisão sistemática + meta-análise | Ensaios randomizados com theta binaural | Relata efeitos em dor, cognição e ansiedade, com certeza baixa e protocolos heterogêneos. | Não estabelece dose, duração ou mecanismo; não é evidência para um preset específico. | Selo “Evidência limitada” para Calma (theta). |
| **Ngo, Martinetz, Born & Mölle (2013)** — *Neuron* | EEG + estimulação auditiva em fase | Estimulação **em fase** com a oscilação lenta aumenta a oscilação, o acoplamento com spindles e a consolidação de memória; fora de fase não. | Exige EEG e alinhamento de fase; não é estímulo aberto. | Declara CLAS fora do escopo; preset Sono é exploratório. |
| **Esfahani, Farboud & Ngo (2023)** — revisão de método | Princípios e boas práticas de CLAS | CLAS depende de detecção de fase, timing e hardware; há muitas fontes de variabilidade. | Não é um efeito de “tocar 40 Hz” ou “tocar 2 Hz”. | Explica por que o app **não** usa o termo “closed-loop”. |
| **Dudysová et al. (2024)** — piloto | CLAS em insônia crônica | Aumento agudo da oscilação lenta, mas sem melhora consistente de sono ou memória. | Não valida estímulo aberto para insônia. | Selo “Não estabelecido” para Sono. |
| **Perrault et al. (2025)** — preprint | CLAS em insônia crônica | CLAS não melhorou sono ou memória declarativa neste estudo. | Preprint: não passou por revisão por pares; ainda assim, é sinal de cautela. | Reforça o selo “Não estabelecido” para Sono. |
| **Hajós et al. (2024)** — GENUS | Ensaio clínico de 6 meses, n = 76 | 40 Hz combinado (luz + som) foi tolerável; o estudo não foi dimensionado para eficácia. | **Não** é o preset de 40 Hz do app; não é monoterapia acústica; não é evidência de eficácia clínica. | Registra GENUS como fora do escopo e evita associação indevida. |
| **Lisman & Jensen (2013)** — *Neuron* | Revisão teórica | Modelo de código theta–gamma para memória de trabalho. | É modelo, não ensaio com este estímulo. | Selo “Base teórica” para Aprender; linguagem “inspirado no modelo”. |
| **Bang, Ni & Davis (2004)** — método | Estatística de cegamento | Define o índice de cegamento `BI = (corretos − errados) / respostas`. | Não corrige um sham detectável; com n pequeno, é descritivo. | Campo `guess` e saída de Bang no `analyze_sessions.py`. |
| **Eldridge et al. (2016)** — CONSORT-piloto | Padrão de relato | Extensão do CONSORT para estudos-piloto e de viabilidade. | Não é um desenho de eficácia confirmatória. | Base do template [`PREREGISTRATION.md`](PREREGISTRATION.md). |
| **Grossman et al. (2017)** — *Cell* | tTIS elétrico | Correntes de kHz cruzam no tecido e geram envelope de baixa frequência em alvo profundo. | Não é acústico; não é replicável por fones. | Origem da analogia aTIS e do aviso de que o “feixe” é perceptual. |

---

## 2. Como isso vira selo de evidência

| Selo | Critério | Presets |
|---|---|---|
| **ASSR estabelecido** | O fenômeno eletrofisiológico foi medido de forma consistente, mas o desfecho cognitivo não está estabelecido. | Foco (40 Hz monaural). |
| **Evidência limitada** | Há estudos humanos, mas com alta heterogeneidade, baixa certeza ou risco de viés. | Fluxo (10 Hz), Calma (6 Hz). |
| **Base teórica** | O protocolo segue um modelo mecanístico, sem ensaio humano consistente com este estímulo. | Aprender (theta–gamma). |
| **Não estabelecido** | Não há evidência de que o estímulo aberto produza o desfecho pretendido; a literatura próxima usa outro método (CLAS). | Sono (2 Hz). |

O selo descreve o **estímulo e o desfecho pretendido**, não a qualidade do software.
Ele não é uma avaliação da Anvisa, do CONEP ou de qualquer agência reguladora.

---

## 3. O que o conjunto **não** permite afirmar

- que o app “sincroniza” ou “arrasta” a atividade cerebral de uma pessoa;
- que 40 Hz “trata” Alzheimer, TDAH, ansiedade ou insônia;
- que o estímulo “estimula seletivamente” uma estrutura profunda;
- que o “feixe” acústico é físico (é ITD/ILD perceptual);
- que o índice de Bang prova cegamento perfeito;
- que um resultado positivo em um participante se generaliza para outro.

Se uma frase do app ou de um texto de apoio sugerir qualquer item acima, ela deve ser
corrigida. Abra uma issue.

---

## 4. Referências completas

- Bang, H., Ni, L., & Davis, C. E. (2004). Assessment of blinding in clinical trials. *Controlled Clinical Trials*, 25(2), 143–156. https://doi.org/10.1016/j.cct.2003.10.016
- Dudysová, D., Janků, K., Piorecký, M., et al. (2024). Closed-loop auditory stimulation of slow-wave sleep in chronic insomnia: a pilot study. *Journal of Sleep Research*, 33(5), e14179. https://doi.org/10.1111/jsr.14179
- Eldridge, S. M., Chan, C. L., Campbell, M. J., et al. (2016). CONSORT 2010 statement: extension to randomised pilot and feasibility trials. *BMJ*, 355, i5239. https://doi.org/10.1136/bmj.i5239
- Esfahani, M. J., Farboud, S., & Ngo, H.-V. V. (2023). Closed-loop auditory stimulation of sleep slow oscillations: basic principles and best practices. *Neuroscience & Biobehavioral Reviews*, 153, 105379. https://doi.org/10.1016/j.neubiorev.2023.105379
- Fatima, I., Zaidi, S., & Sundus, H. (2026). Efficacy of theta binaural beat therapy on pain, cognition and anxiety in adults: a systematic review and meta-analysis of randomized controlled trials. *EXPLORE*. https://doi.org/10.1016/j.explore.2026.103471
- Garcia-Argibay, M., Santed, M. A., & Reales, J. M. (2019). Efficacy of binaural auditory beats in cognition, anxiety, and pain perception: a meta-analysis. *Psychological Research*, 83(2), 357–372. https://doi.org/10.1007/s00426-018-1066-8
- Grossman, N., Bono, D., Dedic, N., et al. (2017). Noninvasive deep brain stimulation via temporally interfering electric fields. *Cell*, 169(6), 1029–1041.e16. https://doi.org/10.1016/j.cell.2017.05.024
- Hajós, M., Boasso, A., Hempel, E., et al. (2024). Safety, tolerability, and efficacy estimate of evoked gamma oscillation in mild to moderate Alzheimer's disease. *Frontiers in Neurology*, 15, 1343588. https://doi.org/10.3389/fneur.2024.1343588
- Ingendoh, R. M., Posny, E. S., & Heine, A. (2023). Binaural beats to entrain the brain? A systematic review of the effects of binaural beat stimulation on brain oscillatory activity, and the implications for psychological research and intervention. *PLOS ONE*, 18(5), e0286023. https://doi.org/10.1371/journal.pone.0286023
- Lisman, J. E., & Jensen, O. (2013). The theta-gamma neural code. *Neuron*, 77(6), 1002–1016. https://doi.org/10.1016/j.neuron.2013.03.007
- Ngo, H.-V. V., Martinetz, T., Born, J., & Mölle, M. (2013). Auditory closed-loop stimulation of the sleep slow oscillation enhances memory. *Neuron*, 78(3), 545–553. https://doi.org/10.1016/j.neuron.2013.03.006
- Oster, G. (1973). Auditory beats in the brain. *Scientific American*, 229(4), 94–102. https://doi.org/10.1038/scientificamerican1073-94
- Perrault, A. A., Ong, J. L., Phillips, E.-M., et al. (2025). Closed-loop auditory stimulation (CLAS) does not improve sleep or declarative memory in chronic insomnia [Preprint]. *medRxiv*. https://doi.org/10.1101/2025.03.04.25321710
- Schwarz, D. W. F., & Taylor, P. (2005). Human auditory steady state responses to binaural and monaural beats. *Clinical Neurophysiology*, 116(3), 658–668. https://doi.org/10.1016/j.clinph.2004.09.014

---

## 5. Como atualizar esta lista

1. Prefira revisões sistemáticas e ensaios com pré-registro; sinalize preprints.
2. Registre o desenho, o achado e o limite — não só o título.
3. Se o estudo mudar um selo de evidência, atualize o preset, o HELP e o README juntos.
4. Não cite um estudo como “prova” de algo que ele não mediu.
5. DOI quebrado ou título divergente: abra uma issue com a correção.

Voltar para o [HELP](HELP.md) · [Protocolo de validação](VALIDATION-PROTOCOL.md) ·
[Pré-registro](PREREGISTRATION.md).
