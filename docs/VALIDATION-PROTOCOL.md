# Protocolo de validação — NeuroSound aTIS

Documento operacional para testar se os protocolos acústicos produzem algum efeito
mensurável em cognição. Escrito para ser **pré-registrável**: cada decisão abaixo
deve ser fixada antes da coleta.

> A hipótese é deliberadamente modesta. O objetivo não é provar que o app "aumenta
> a inteligência", e sim testar se ele altera algo mensurável — e, se alterar, se
> esse algo é o batimento ou apenas expectativa.

---

## 1. Hipótese

**H1 (primária).** Em uma tarefa de memória de trabalho (N-Back 2), a condição
ativa produz acurácia superior à condição sham, dentro do mesmo participante.

**H0.** Não há diferença entre ativa e sham.

**Hipótese secundária (exploratória).** A condição ativa reduz o tempo de reação
no PVT (vigilância) e o escore de ansiedade (STAI-E) em relação ao sham.

**O que falsifica o projeto:** ausência de efeito na primária com IC de 95%
excluindo efeitos maiores que d = 0,2. Nesse caso, o protocolo morre — não se
"ajusta até dar significativo".

---

## 2. Desenho

- **Delineamento:** within-subject, 3 condições, medidas repetidas.
- **Condições:**
  1. `ATIVA` — batimento no Δf do protocolo.
  2. `SHAM` — mesmo timbre, portadora, CFC, ruído e volume; sem o batimento.
  3. `SILÊNCIO` — fones sem sinal (controle de expectativa e de repouso).
- **Ordem:** contrabalanceada por quadrado latino (6 ordens).
- **Intervalo entre sessões:** ≥ 24 h, mesmo horário do dia (± 1 h).
- **Duração da estimulação:** 20 min por sessão.
- **Fones:** confirmados e testados L/R em **cada** sessão; o app grava
  `headphones = true` somente depois da confirmação. Sessão sem confirmação não entra
  na análise principal.

> **Exposição prévia:** a meta-análise de Garcia-Argibay et al. (2019) sugere que
> expor o participante **antes** da tarefa (ou antes e durante) produz resultados
> melhores do que expor apenas durante. Este protocolo mantém 10 min de exposição
> antes do N-Back e registra o tempo total. Não trate “exposição prévia” como variável
> livre: decida no pré-registro se ela é fixa ou manipulada.

### Por que três braços

Dois braços (ativa vs sham) não distinguem "efeito do batimento" de "efeito de
sentar com fones por 20 minutos". O braço silêncio ancora o repouso. Se ativa ≈
sham ≈ silêncio, não há nada. Se ativa > sham = silêncio, há algo específico.

---

## 3. Poder estatístico

Teste t pareado, α = 0,05 bilateral, poder = 80%:

| Efeito (d_z) | n necessário | Interpretação |
|---|---|---|
| 0,2 (pequeno) | ~196 | o que a literatura de binaural sugere |
| 0,3 (pequeno–médio) | ~88 | alvo realista |
| 0,5 (médio) | ~32 | otimista |

Com correção para 3 comparações (α = 0,0167): ~116 para d = 0,3.

**Consequência prática:** estudos com n = 20 nesta área são incapazes de detectar
o efeito que eles próprios hipotetizam. Se não houver recurso para n ≥ 88, o
projeto deve ser apresentado como **piloto**, não como evidência.

---

## 4. Tarefas e desfechos

| Desfecho | Instrumento | Papel | Tempo |
|---|---|---|---|
| Acurácia | N-Back 2 (letras) | **primário** | durante + pós |
| Acurácia | N-Back 3 | secundário | pós |
| Tempo de reação | PVT-3 (5 min) | secundário (arousal) | pré + pós |
| Raciocínio fluido | Raven APM (12 itens) | exploratório | pós |
| Ansiedade | STAI-E (6 itens) | secundário | pré + pós |
| Sonolência | KSS | controle | pré + pós |
| Cegamento | "Você acha que recebeu ativa ou sham?" | manipulação | pós |

**Ordem dentro da sessão:**

```
0 min    KSS + STAI-E + PVT (baseline)
10 min   inicia estimulação
30 min   N-Back 2 e 3 (durante a estimulação)
50 min   Raven + STAI-E + pergunta de cegamento
```

O N-Back é feito **durante** a estimulação porque o efeito, se existir, é de
estado — não de traço.

---

## 5. Cegamento

O app implementa a condição sham em `src/lib/engine.ts` (`setSham`):

- **`silent`** — remove o offset de Δf. Indicado para protocolos binaurais, onde o
  batimento é sutil e a remoção é pouco detectável.
- **`detuned`** — mantém a modulação de amplitude, mas a 0,2 Hz (abaixo da banda
  delta). Indicado para protocolos monaurais, onde remover o pulso seria óbvio.

**Modo cego (implementado):** em “Condição experimental” escolha **Cega**. Ao
iniciar, o app sorteia a condição de uma fila balanceada (um ativa e um sham a cada
dois sorteios), oculta o rótulo e grava a condição verdadeira no registro da
sessão. A tela mostra apenas um código (ex.: `NS-7K3M`). Para revelar depois, use o
PIN de experimentador definido antes da coleta.

**Proveniência do DSP:** cada registro novo inclui o SHA-256 do worklet
(`dspVersion`), calculado a partir dos bytes que o navegador carregou. Guarde o CSV
ou JSON junto com a versão do app e o resultado do diagnóstico (16/16).

**Limitação:** o PIN evita revelação acidental, não é segurança forte — o dado
fica no `localStorage`. O participante não deve operar a tela nem olhar o painel de
análise. Para estudo sério, rode em um dispositivo que ele não controla.

**Checagem de cegamento:** logo após a sessão e **antes** de revelar a condição,
pergunte “qual condição você acha que recebeu?” (ativa / sham / não sei) e registre no
formulário de resultado do app (campo `guess`). O script calcula o **índice de Bang**
por condição:

```text
BI = (corretos − errados) / respostas
```

- “não sei” entra no denominador com 0;
- apenas sessões com `blind=true` entram;
- `BI = 0` é compatível com cegamento perfeito; `BI = ±1` é o extremo;
- com n pequeno, o índice é descritivo. Reporte também a proporção de acertos entre
  quem decidiu.

Se > 70% dos participantes acertarem a condição **e** o BI se afastar de 0, o
cegamento provavelmente falhou; interprete o efeito com cautela e discuta a
detectabilidade do sham. Não “conserte” o resultado removendo sessões.

**Fones e batimento:** pergunte também “você ouviu o batimento?” (sim / não / não sei)
e grave em `beatPerceived`. Em modo binatural, “não” pode indicar fone mono, volume
baixo ou Δf fora da faixa audível — não é o mesmo que ausência de efeito.

---

## 6. Controles e confundidores

Registrar e, quando possível, padronizar:

- sono da noite anterior (horas);
- cafeína nas 4 h anteriores (sim/não, mg);
- hora do dia;
- limiar auditivo (triagem 250–8000 Hz) e uso de fones;
- volume percebido (calibração subjetiva: "confortável, não alto");
- expectativa prévia (escala 0–10 antes da primeira sessão).

**Excluir:** perda auditiva significativa, zumbido ativo, histórico de epilepsia
fotossensível, gestação, implante coclear, marca-passo.

---

## 7. Análise

1. **Primária:** modelo misto linear (ou ANOVA de medidas repetidas) com
   `condição` como efeito fixo e intercepto aleatório por participante.
2. **Efeito:** d_z de Cohen com IC bootstrap (10.000 reamostragens).
3. **Múltiplas comparações:** Holm–Bonferroni nas secundárias.
4. **Equivalência:** se o IC de 95% do efeito primário estiver inteiramente dentro
   de ±0,2, declarar equivalência prática (não "ausência de evidência").
5. **Cegamento:** índice de Bang por condição, com IC bootstrap descritivo; reportar
   acertos, erros e “não sei” separadamente.
6. **Pré-registro:** OSF, com hipótese, n, tarefas, desfechos e plano de análise
   congelados antes da coleta. Use [`PREREGISTRATION.md`](PREREGISTRATION.md) como
   ponto de partida e mapeie o relato para CONSORT-piloto (Eldridge et al., 2016).

**Não fazer:** p-hacking, exclusão de outliers sem critério prévio, troca de
desfecho primário após ver os dados, "tendência marginal" (p = 0,07 não é efeito).

---

## 8. Segurança e critérios de parada

- Volume inicial baixo; o app não mede SPL — calibrar manualmente.
- Encerrar imediatamente diante de dor, zumbido, tontura, náusea ou desconforto.
- Sessão máxima de 30 min contínuos (o app tem timer).
- Registrar eventos adversos em formulário padronizado.

---

## 9. O que este protocolo NÃO prova

- Não mede neurofisiologia. Para afirmar "entrainment", é preciso EEG (ASSR,
  potenciais evocados) além do comportamento.
- Não testa transferência para inteligência. Raven é exploratório e,
  historicamente, treino cognitivo não transfere para *g*.
- Não distingue mecanismo. Um efeito positivo pode ser arousal, atenção ou
  simplesmente prazer de ouvir o estímulo.
- Não transforma o app em CLAS. A estimulação é aberta; não há EEG nem alinhamento à
  fase da oscilação lenta. “Closed-loop” exige hardware e método próprios.

Leituras e limites por estudo: [`REFERENCES.md`](REFERENCES.md).

---

## 10. Checklist antes de coletar

- [ ] Hipótese e desfecho primário congelados
- [ ] Cálculo de n documentado
- [ ] Condições sham validadas no diagnóstico do app (16/16)
- [ ] Ordem contrabalanceada gerada
- [ ] PIN de experimentador definido e modo cego testado
- [ ] Confirmação de fones e teste L/R incluídos no roteiro de cada sessão
- [ ] Pergunta de palpite de condição e “ouviu o batimento?” no roteiro
- [ ] Índice de Bang definido como desfecho de cegamento (descritivo)
- [ ] Formulário de eventos adversos
- [ ] Template de [`PREREGISTRATION.md`](PREREGISTRATION.md) preenchido
- [ ] Pré-registro submetido
- [ ] Análise escrita antes dos dados
- [ ] Script de análise testado com dados fictícios, incluindo a saída de Bang
