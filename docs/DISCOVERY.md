# Como descobrir se algo funciona

Duas perguntas diferentes costumam ser confundidas:

1. **"Consigo reproduzir o que fiz?"** → memória. O registro de sessões resolve.
2. **"O que fiz funcionou?"** → descoberta. Exige desfecho, comparação e amostra.

Salvar parâmetros é a primeira. Sem a segunda, o histórico é só um diário bem
organizado.

---

## 1. A pergunta operacional

"Essas frequências melhoram o raciocínio?" não é testável. Traduza para algo
que produza um número:

> Em uma tarefa de memória de trabalho (N-Back 2), a acurácia na condição
> **ativa** é maior do que na condição **sham**, dentro do mesmo participante?

Uma pergunta, um desfecho, uma comparação. Tudo o mais é exploratório.

---

## 2. Três níveis de evidência

| Nível | Exemplo | O que prova | Custo |
|---|---|---|---|
| Auto-relato | "senti mais foco" (0–10) | quase nada sozinho; sensível a expectativa | grátis |
| Comportamento | N-Back, PVT, tempo de reação | que algo mensurável mudou | uma tarefa externa |
| Fisiologia | EEG, ASSR, potenciais evocados | que o cérebro respondeu ao estímulo | hardware e laboratório |

O app registra auto-relato e aceita o resultado de uma tarefa externa. Ele **não**
mede fisiologia. Portanto, no máximo, ele pode mostrar um efeito comportamental —
nunca "entrainment" cortical.

---

## 3. O ciclo de descoberta

1. **Defina o desfecho primário** antes de coletar. Ex.: acurácia no N-Back 2.
2. **Atribua um código ao participante** (P01, P02…). Sem isso não há pareamento.
3. **Ligue o modo cego.** A condição é sorteada e oculta; o código da sessão fica
   no registro.
4. **Rode a sessão** com o volume calibrado. Não mexa nos parâmetros no meio.
5. **Registre o resultado** ao final: acurácia, tempo de reação e auto-relato.
6. **Exporte o CSV.** É o dado bruto; guarde-o.
7. **Rode a análise** (`scripts/analyze_sessions.py`).
8. **Leia o efeito e o intervalo de confiança**, não só o p.
9. **Replique** em amostra independente antes de chamar de descoberta.

---

## 4. O que o app salva

Cada início de sessão cria um registro — inclusive sessões interrompidas:

| Campo | Para quê |
|---|---|
| `id` | código da sessão (ex.: `NS-7K3M`), sem informação da condição |
| `participant` | pareamento ativa × sham |
| `condition` | `active` ou `sham` (oculto até revelar) |
| `sham` | `off`, `silent` ou `detuned` |
| `blind` | se a condição foi sorteada |
| `protocolId` / `protocolName` | qual preset |
| `mode` / `noiseType` | binatural, monaural, híbrido; cor do ruído |
| `params` | os 9 parâmetros do DSP (estado final no modo manual; snapshot inicial no cego) |
| `startedAt` / `endedAt` / `elapsedSec` | quando e por quanto tempo |
| `ratings` | foco, calma, alerta (0–10) |
| `accuracyPct` / `reactionMs` | resultado da tarefa externa |
| `notes` | sono, cafeína, intercorrências |

O botão **Carregar** no histórico restaura os parâmetros de qualquer sessão. É
assim que uma configuração útil vira reutilizável.

---

## 5. Análise

O CSV tem uma linha por sessão. O script agrupa por participante, tira a média de
cada condição e faz o teste pareado:

```bash
# desfecho primário
python scripts/analyze_sessions.py sessoes.csv --metric accuracyPct

# tempo de reação (menor é melhor)
python scripts/analyze_sessions.py sessoes.csv --metric reactionMs --lower-is-better

# auto-relato exploratório
python scripts/analyze_sessions.py sessoes.csv --metric focus
```

Saída típica:

```
Métrica: accuracyPct   ·   Δ = ativa − sham
Participantes pareados: 24

Participante       ativa       sham          Δ
----------------------------------------------
P01               82.000     78.000     +4.000
P02               74.000     75.000     -1.000
...

Δ médio:      +1.840   IC95% [-0.420, +4.100]
d_z:          +0.180   IC95% [-0.040, +0.400]
p (aprox.):   0.0961   (bilateral, aproximação normal)
Veredito:     inconclusivo (IC95% cruza 0 e/ou o limite de ±0,2)
```

### Como ler

| d_z | Leitura |
|---|---|
| < 0,2 | efeito trivial; na prática, indistinguível de ruído |
| 0,2 – 0,5 | pequeno; precisa de n alto e replicação |
| 0,5 – 0,8 | médio; raro em estimulação não invasiva |
| > 0,8 | grande; desconfie de viés antes de comemorar |

O que importa é o **intervalo de confiança**, não o ponto:

- IC inteiro acima de +0,2 → efeito positivo consistente.
- IC inteiro dentro de ±0,2 → equivalência prática (não "ausência de evidência").
- IC cruzando 0 → inconclusivo; não prova que não funciona.

---

## 6. O que conta como descoberta

Uma configuração só merece o nome se cumprir **todos**:

- [ ] O desfecho primário foi definido antes da coleta.
- [ ] A condição foi sorteada e oculta (sham crível).
- [ ] O IC de 95% exclui o zero **e** o limite de relevância.
- [ ] O resultado replicou em amostra independente.
- [ ] O efeito não é explicado por expectativa, sono, cafeína ou hora do dia.
- [ ] O tamanho da amostra foi calculado, não improvisado.

Se qualquer item falhar, é **piloto**, não descoberta.

---

## 7. Erros que matam a descoberta

| Erro | Por que mata |
|---|---|
| n = 10 e "deu significativo" | com n pequeno, o acaso produz significância |
| testar 9 parâmetros e reportar o que deu p < 0,05 | inflação do erro tipo I |
| trocar o desfecho depois de ver os dados | p-hacking |
| comparar ativa com "nada", sem sham | não separa estímulo de expectativa |
| deixar o participante ver a condição | quebra o cegamento |
| mudar parâmetros no meio da sessão | o registro vira um retrato final, não uma série temporal |
| chamar p = 0,07 de "tendência" | não é efeito |

---

## 8. Limitações do modo cego atual

- **Não é à prova de curiosidade.** O PIN protege contra revelação acidental, mas
  o dado está no `localStorage` e pode ser lido no devtools. Para estudo sério,
  use um navegador/dispositivo que o participante não controla.
- **A tela ainda mostra o áudio.** O rótulo da condição some, mas o escopo e os
  medidores continuam visíveis. Um participante atento pode inferir. O ideal é o
  participante não olhar a tela.
- **Silêncio é detectável.** Se você usar um braço sem áudio, ele não é cego por
  natureza.
- **Sem SPL.** O app não sabe o volume real no tímpano. Calibre manualmente.
- **Auto-relato é exploratório.** Não substitui tarefa comportamental.

---

## 9. Checklist rápido

- [ ] Desfecho primário escrito
- [ ] n calculado (ver `docs/VALIDATION-PROTOCOL.md`)
- [ ] PIN definido antes de entregar a tela
- [ ] Código de participante preenchido
- [ ] Modo cego ligado
- [ ] Volume calibrado e parâmetros travados
- [ ] Resultado registrado ao final de cada sessão
- [ ] CSV exportado e guardado
- [ ] Análise rodada com o script
- [ ] Decisão tomada pelo IC, não pelo p
