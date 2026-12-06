# Decisões da v1 → v2

Registro do que foi corrigido em relação ao `NeuroSound-SDD.txt` e por quê.
Cada item é verificável: ou por teste automatizado no app, ou por cálculo.

---

## 1. O `TEST 3` do SDD media a frequência errada

O harness original fazia:

```js
combined[i] = left[i] * right[i];
// ...
const estimatedDiffFreq = zeroCrossings / (2 * durationSec);
```

Com `f1 = 250` e `f2 = 290`:

```
sin(2π·250t) · sin(2π·290t) = ½[cos(2π·40t) − cos(2π·540t)]
```

O produto contém **a diferença (40 Hz) e a soma (540 Hz)**. O zero-crossing rate é
dominado pela componente de 540 Hz, então a estimativa retorna **~540 Hz**, não 40.
O teste passaria "verde" medindo outra coisa.

Além disso, multiplicar L por R só tem significado físico se os dois sinais
chegarem ao **mesmo ouvido** — não é o caso de um batimento binaural, que é
calculado no tronco encefálico.

**Correção:** o batimento é extraído pela envoltória (retificação + passa-baixa) e
medido por FFT com interpolação parabólica. O teste `beat-mono` mede 10,00 Hz para
`Δf = 10 Hz` (erro < 0,01 Hz).

---

## 2. Batimento binaural de 40 Hz é o protocolo mais frágil

Batimentos binaurais acima de ~30 Hz são pouco e irregularmente percebidos: a
resolução de fase do complexo olivar cai com a frequência. Para 40 Hz o caminho
robusto é **monaural isocrônico** (gating), que produz um ASSR de 40 Hz.

**Correção:** o conceito de "protocolo" passou a incluir o **modo de entrega**.
O protocolo *Foco* usa `mode: 'monaural'`; *Fluxo* (10 Hz) usa `binaural`, que é
onde o ITD funciona melhor.

---

## 3. ILD com panning completo destrói o batimento binaural

A v1 aplicava `gainL = cos(...)`, `gainR = sin(...)`, o que zera uma orelha no
extremo. Sem as duas orelhas, não existe batimento binaural.

**Correção:** ILD limitado a **±4,5 dB** (`g = 10^(±ildDb/40)`), garantindo que
ambas as orelhas sempre recebam sinal. O movimento espacial continua perceptível.

---

## 4. `φ_spatial` estava na equação, mas não no código

O SDD modelava um deslocamento de fase espacial, mas o processador implementava
apenas ganho (ILD). O ITD — justamente onde o complexo olivar é mais sensível —
não existia.

**Correção:** linha de atraso circular com **interpolação linear** e até ±0,7 ms
por orelha. O teste `itd` mede 29 amostras para 0,6 ms a 48 kHz, com correlação
1,000.

> Nota de implementação: delays são simétricos em torno de uma base de 0,7 ms, de
> modo que o atraso nunca fica negativo durante a varredura.

---

## 5. O limitador em −6 dBFS não protege audição

dBFS não se converte em SPL: depende da sensibilidade do fone e do volume do
sistema. Além disso, o limitador da v1 era por bloco e aplicava o ganho do bloco
*seguinte*, deixando o primeiro transiente passar (medido: pico 1,000).

**Correção:**

- limitador **por amostra** com envelope follower (ataque 1 ms, release 150 ms);
- soft clip `tanh` com joelho em 0,90 e teto em 0,98 — C1-contínuo, sem clique;
- o app declara explicitamente que **não mede SPL** e orienta calibração manual.

---

## 6. Ruído mono e correlacionado entre as orelhas

A v1 somava o mesmo ruído rosa nos dois canais. Isso soma +6 dB no centro
percebido, come headroom e mascara o batimento.

**Correção:** geradores independentes por orelha, com passa-baixa em 2 kHz.
Teste `noise-colour`: centroide de 100 Hz (marrom) contra 868 Hz (branco).

---

## 7. O gerador de ruído marrom nunca era usado

`noiseSample()` sempre recebia o gerador rosa, independentemente de
`noiseType`. O seletor "marrom" produzia rosa.

**Correção:** o despacho escolhe o gerador correto (`PinkGen` / `BrownGen`).
Coberto pelo teste de coloração acima.

---

## 8. Frequências suavizadas quebravam a definição do envelope

A v1 derivava o envelope do próprio incremento de fase da portadora suavizada, o
que acoplava `Δf` à suavização de `f_c`.

**Correção:** `Δf` tem acumulador de fase próprio (`beatPhase`), garantindo
envelope exato mesmo durante transições de parâmetro.

---

## 9. "Beamforming" e "alternância hemisférica" são experiência, não mecanismo

Não há base para afirmar que panning lento "estimula alternadamente os
hemisférios", nem que se possa "mirar" uma estrutura profunda por fones. O texto
da UI e o README foram ajustados: fala-se em **foco do envelope** e **experiência
espacial**, sem claim neurológico.

---

## 10. Camada de método v1.2 (sem tocar no DSP)

A v1.2 não muda a síntese. Ela registra o que a literatura permite afirmar e o que o
participante percebeu, para que o CSV não seja interpretado como prova de eficácia.

| Decisão | Por quê |
|---|---|
| **Selo de evidência por preset** | “Foco” e “Sono” não podem ser lidos como promessa. O selo separa ASSR estabelecido, evidência limitada, base teórica e não estabelecido. |
| **Guardrail de Δf > 30 Hz no modo binatural** | O batimento binaural é percebido em ~1–30 Hz (Oster, 1973; Ingendoh et al., 2023). Acima disso, o slider produzia rugosidade, não batimento. O aviso sugere monaural, mas não bloqueia. |
| **Confirmação de fones + teste L/R por sessão** | Sem fones, o batimento binaural se cancela acusticamente. O teste toca 440 Hz em um canal, confirma o roteamento e grava `headphones` no registro. Não mede polaridade absoluta. |
| **“Ouviu o batimento?” (`beatPerceived`)** | Separa falha de fone/volume de ausência de efeito. É auto-relato, não medida. |
| **Palpite de condição (`guess`) e índice de Bang** | O cegamento deixa de ser uma suposição. `BI = (corretos − errados) / respostas`, com “não sei” valendo 0; só sessões `blind=true`. É descritivo, não corrige o efeito. |
| **Template de pré-registro** | Hipótese, n, desfecho primário, ordem, cegamento e plano de análise precisam ser congelados antes da coleta. |

O CSV passa de 29 para **32 colunas**; registros antigos recebem `headphones = null`,
`beatPerceived = ""` e `guess = ""` na normalização. A versão do app sobe para `1.2.0`.

**O que não entrou:** HRTF, tFUS/LIFU, CLAS com EEG e GENUS. Nenhum deles é um ajuste
de software; todos mudam hardware, regulação ou o próprio desenho.

---

## O que continua em aberto

- **Validação perceptiva**: os protocolos são hipóteses plausíveis, não achados.
  Falta um estudo com N-Back / tempo de reação, cego, com placebo.
- **Calibração de nível**: sem medição de SPL, o teto de segurança é relativo.
  Um passo natural é um teste de limiar auditivo para estimar o ganho do fone.
- **Background audio**: para o modo "Study Companion" no mobile é preciso
  empacotar com Capacitor e configurar a sessão de áudio (`mixWithOthers` no iOS,
  foreground service no Android).
- **Polaridade absoluta**: o teste L/R confirma o roteamento, mas não se o fone
  inverte a fase. Um teste de polaridade exigiria um microfone ou um arquivo de
  referência.
