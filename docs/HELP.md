<a id="topo"></a>

<p align="center">
  <img
    src="assets/neurosound-logo.png"
    alt="NeuroSound — aTIS: cérebro estilizado com ondas sonoras e anéis, sobre fundo escuro"
    width="560"
  />
</p>

# 📖 NeuroSound — Guia de uso

> **Resumo:** este guia explica como usar o NeuroSound, o que cada controle faz, como
> rodar uma sessão cega, como exportar e analisar os dados e o que o app **não** faz.
> Ele foi escrito para duas pessoas: quem usa o app sozinho e quem conduz um piloto
> com participantes.
>
> **Versão:** 1.3.0 · **Interface:** pt-BR · **Revisão:** 2026-12-06

**Atalhos:** [O que é](#oque) · [Primeiros passos](#primeiros) · [Protocolos](#protocolos) ·
[Parâmetros](#parametros) · [Cego e sham](#cego) · [Sessões](#sessoes) ·
[Modo participante](#participante) · [Dados](#dados) · [Diagnóstico](#diagnostico) ·
[Análise](#analise) · [Problemas](#problemas) · [Glossário](#glossario)

---

<a id="oque"></a>

## 1. O que é (e o que não é)

O NeuroSound é um **protótipo de pesquisa** que gera estímulos acústicos em tempo real
no navegador:

- batimentos **binaurais** (uma frequência em cada ouvido);
- modulação **monaural isocrônica** (o mesmo tom ligado e desligado no ritmo do envelope);
- **acoplamento theta–gamma** (um envelope lento modulando um envelope rápido);
- **ITD fracionário** (atraso entre ouvidos em passos menores que uma amostra);
- **sham** e **sorteio cego** para desenho controlado;
- **registro de sessões** com exportação CSV/JSON;
- **16 diagnósticos** que medem o áudio renderizado, não apenas o parâmetro pedido.

No modo **monaural**, o envelope existe fisicamente na cóclea. No modo **binaural**, o
batimento é gerado pela comparação de fase no tronco encefálico — não há envelope
acústico no ar.

O que ele **não** é:

| Não é | Por quê |
|---|---|
| Dispositivo médico | Não tem registro na Anvisa, não mede SPL e não trata doença. |
| Replicação do tTIS | O tTIS elétrico cruza correntes no tecido; aqui o som vira disparo no nervo auditivo e a fase é calculada no tronco encefálico. É uma **analogia de engenharia**. |
| Feixe acústico físico | O “feixe” é uma metáfora perceptual (ITD/ILD). Não há focalização de energia no cérebro; isso exigiria tFUS/LIFU, com outra técnica e outra regulação. |
| Prova de efeito | O app permite **testar** hipóteses. Ele não confirma que elas funcionam. |
| App de produtividade | Não há promessa de foco, QI, memória ou cura. |
| Serviço online | Não há conta, backend, banco de dados nem sincronização. |

> **Aviso:** os efeitos de estimulação acústica são pequenos, dependentes do estado e
> variáveis entre pessoas. Se um estudo não mostrar efeito, o resultado é esse.

---

<a id="primeiros"></a>

## 2. Requisitos e primeiros passos

### 2.1 Requisitos

| Item | Recomendado |
|---|---|
| Navegador | Chrome, Edge, Firefox ou Safari 14.5+ com **AudioWorklet** |
| Contexto | `https://` ou `localhost` (AudioWorklet exige contexto seguro) |
| Áudio | Fones de ouvido **estéreo**; cabo é mais previsível que Bluetooth |
| Sistema | Volume do sistema confortável e limitado |
| Tela | Celular funciona, mas mantenha a tela ligada durante a sessão |

O app não instala nada, não pede login e não envia áudio para servidor.

**Versão publicada:** [neurosound.singularislabs.com.br](https://neurosound.singularislabs.com.br/) — mesma build, servida por GitHub Pages sobre HTTPS (requisito do AudioWorklet).

### 2.2 Rodar localmente

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (por padrão, `http://localhost:5173`).

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

### 2.3 Primeira sessão em 5 minutos

1. Coloque o fone e comece com o **volume do sistema baixo**.
2. **Confirme o uso de fones** e use **Testar esquerda/direita** para ouvir um tom curto
   de 440 Hz em cada lado. O início só é liberado depois da confirmação.
3. Escolha um protocolo (o padrão é **Foco**).
4. Confira o tempo (o padrão do protocolo é aplicado).
5. Clique em **Iniciar sessão**.
6. Ajuste o **Volume** aos poucos; o slider do app vai de 0 a 0,90 (0–90%).
7. Clique em **Encerrar sessão** ou espere o timer chegar a zero.
8. Preencha o resultado da última sessão (foco, calma, alerta, “ouviu o batimento?”,
   palpite de condição e, se houver, tarefa).
9. Exporte o CSV em **Registro de sessões** antes de limpar o navegador.

> O botão de play precisa de um gesto do usuário. Se você recarregar a página, o
> navegador pode suspender o áudio até o próximo clique.

---

<a id="tela"></a>

## 3. Mapa da tela

| Área | O que faz |
|---|---|
| **Campo acústico** | Visualização do envelope; em sessão cega mostra 0,2 Hz para não revelar a condição. |
| **Análise** | Osciloscópio/medidor de RMS e pico do sinal renderizado. |
| **Protocolo** | Cinco presets com modo, banda e duração sugerida. |
| **Transporte** | Iniciar/Encerrar, timer regressivo, duração (10/20/30 min), confirmação de fones e teste L/R. |
| **Parâmetros** | Nove controles ao vivo; travados durante sessão cega. |
| **Condição experimental** | Manual (ativa/sham) ou Cega (sorteio balanceado). |
| **Registro de sessões** | Código, condição (oculta), histórico, PIN e exportação. |
| **Diagnóstico do sinal** | 16 testes offline do worklet. |
| **Perfil** | Dados locais e telemetria opt-in. |
| **Rodapé** | Aviso científico, atalho **Ajuda** e link **Apoiar o projeto**. |

<p align="center">
  <img
    src="assets/neurosound-screenshot.png"
    alt="Tela principal do NeuroSound: campo acústico, protocolos, transporte, análise e parâmetros"
    width="100%"
  />
  <br />
  <sub>Tela principal na versão 1.1 (tema escuro).</sub>
</p>

<p align="center">
  <img
    src="assets/neurosound-field.gif"
    alt="Animação do campo acústico: o foco do envelope varre a cabeça da esquerda para a direita, com anéis de batimento"
    width="640"
  />
  <br />
  <sub>Campo acústico em loop de 2,5 s (envelope de 2 Hz, movimento de 0,4 Hz).</sub>
</p>

O selo no topo mostra a taxa de amostragem **real** depois que a primeira sessão
inicia (o navegador pode usar 44,1 kHz ou 48 kHz conforme o dispositivo). O harness
de diagnóstico cobre as duas taxas: 48 kHz nos testes principais e 44,1 kHz nos
testes de continuidade, batimento e ITD.

O atalho **Ajuda**, na barra superior e no rodapé, abre `/ajuda.html` — uma versão
curta e estática deste guia, sem scripts de terceiros e sem requisições externas.
Ela funciona offline e não substitui este documento.

---

<a id="protocolos"></a>

## 4. Protocolos

Cinco presets. Os valores são pontos de partida, não recomendações clínicas.

| Protocolo | Banda | Modo | Portadora | Δf | Sessão | Evidência | Intenção declarada |
|---|---|---|---|---|---|---|---|
| **Foco** | Gamma 40 Hz | Monaural | 220 Hz | 40 Hz | 20 min | ASSR estabelecido | Vigília atenta; gating isocrônico a 40 Hz. |
| **Fluxo** | Alpha 10 Hz | Binatural | 200 Hz | 10 Hz | 20 min | Limitada | Calma alerta; faixa em que o ITD é mais preciso. |
| **Aprender** | Theta–Gamma 6/40 | Híbrido | 240 Hz | 40 Hz | 25 min | Base teórica | Acoplamento 6 Hz → 40 Hz. |
| **Calma** | Theta 6 Hz | Binatural | 180 Hz | 6 Hz | 15 min | Limitada | Transição para relaxamento. |
| **Sono** | Delta 2 Hz | Binatural | 150 Hz | 2 Hz | 30 min | Não estabelecido | Desaceleração antes de dormir; ruído marrom. |

O selo de evidência aparece na interface, abaixo do racional do protocolo. Ele resume o
que a literatura sustenta para **aquele tipo de estímulo**, não um resultado clínico:

| Selo | Significado |
|---|---|
| **ASSR estabelecido** | A resposta auditiva em regime estacionário de 40 Hz é um fenômeno medido; isso **não** implica efeito cognitivo. |
| **Evidência limitada** | Há estudos, mas com alta heterogeneidade e baixa certeza; não há previsão individual. |
| **Base teórica** | O preset segue um modelo (theta–gamma), sem ensaio humano consistente com este estímulo. |
| **Não estabelecido** | Não há evidência de que o estímulo aberto melhore sono; CLAS exige EEG e não é o que o app faz. |

Detalhes, desenho e limites de cada estudo: [`REFERENCES.md`](REFERENCES.md).

O que a literatura permite dizer com honestidade:

- frequências e envelopes podem modular **arousal, atenção e consolidação**;
- os efeitos são **pequenos**, dependentes de estado e individualmente variáveis;
- **não** há base para “injetar lógica”, “aumentar o QI” ou estimular seletivamente
  uma estrutura profunda por fones;
- “estimulação acústica do vago” não tem base mecanística demonstrada.

> Os nomes “Foco”, “Calma” e “Sono” descrevem a **intenção do preset**, não um
> resultado garantido. Não use o app para substituir tratamento.

### 4.1 Por que o Foco é monaural

Batimentos binaurais acima de ~30 Hz são pouco confiáveis: o complexo olivar superior
resolve diferenças de fase com precisão menor nessa faixa. O preset Foco usa
**gating monaural** a 40 Hz nos dois ouvidos, que gera um estímulo isocrônico robusto
sem depender de batimento interaural.

Por isso, no modo **Binatural**, o app mostra um aviso quando Δf passa de 30 Hz e
oferece o botão **Usar monaural**. O aviso não bloqueia o controle: ele informa que,
acima dessa faixa, o que você ouve deixa de ser um batimento e passa a ser rugosidade.
O preset **Foco** já nasce em monaural; o **Aprender** usa o envelope monaural de 40 Hz
dentro do modo híbrido.

### 4.2 Duração

Ao escolher um protocolo, a duração sugerida é aplicada (15, 20, 25 ou 30 min). Os
botões **10/20/30 min** substituem esse valor. O timer sempre mostra o tempo real.

---

<a id="parametros"></a>

## 5. Parâmetros

Nove parâmetros, todos suavizados (≈30 ms) para evitar cliques. Faixas conferidas no
worklet.

| Parâmetro | Faixa | O que faz | Cuidado |
|---|---|---|---|
| **Portadora** | 60–900 Hz | Frequência do tom base. | Tons muito graves somem em fones pequenos; muito agudos cansam. |
| **Envelope (Δf)** | 0,5–60 Hz | Taxa do batimento (binatural) ou do gating (monaural). | Acima de ~30 Hz, o batimento binatural deixa de ser percebido; use monaural. |
| **Theta** | 0,5–12 Hz | Frequência do envelope lento do CFC. | Só afeta o leito tonal. |
| **Profundidade (CFC)** | 0–1 | Quanto o theta modula o tom. | 0 desliga o CFC. |
| **Movimento** | 0–2 Hz | Velocidade do vai-e-vem espacial. | 0 deixa estático. |
| **Amplitude (espacial)** | 0–1 | Quanto o som se desloca (ITD/ILD). | ILD máximo ±4,5 dB; nunca silencia um ouvido. |
| **Direção percebida (ITD)** | −0,7 a +0,7 ms | Atraso interaural estático. | Desloca a imagem percebida para um lado; não é um feixe físico. Use pouco. |
| **Ruído** | 0–0,3 | Nível do mascaramento. | Ruído é intencional; não é defeito. |
| **Volume** | 0–0,90 | Ganho de saída. | Não é SPL. Comece baixo. |

### 5.1 Modos de entrega

| Modo | O que acontece | Quando usar |
|---|---|---|
| **Binatural** | L = fc, R = fc + Δf. O batimento é a diferença. | Δf até ~30 Hz; protocolos Fluxo, Calma e Sono. |
| **Monaural** | Mesmo tom nos dois ouvidos, ligado/desligado no ritmo de Δf. | Δf alto (40 Hz) e quando o batimento binatural é instável. |
| **Híbrido** | Binatural + envelope monaural + CFC. | Protocolo Aprender (6/40 Hz). |

### 5.2 Ruído

O ruído é **decorrelacionado por ouvido** e filtrado em ~2 kHz. Isso evita que ele
soma +6 dB no centro e mascare o tom.

| Cor | Característica | Uso típico |
|---|---|---|
| **Rosa** | Energia cai ~3 dB/oitava; equilíbrio natural. | Padrão. |
| **Marrom** | Mais grave, menos agudo; menos fadiga. | Sono. |
| **Branco** | Energia igual por Hz; mais “chiado”. | Teste e mascaramento forte. |

### 5.3 O que o DSP faz por baixo

- osciladores com acumulador de fase em dupla precisão;
- atraso fracionário real para ITD (interpolação linear);
- ILD de ±4,5 dB, sem panning duro;
- DC blocker (~3,5 Hz), limitador de bloco e soft clip em 0,98;
- fade-in de 2 s e fade-out de 1,2 s no transporte;
- mudanças de parâmetro com `setTargetAtTime`, sem descontinuidade.

O worklet é autocontido (`public/atis-processor.js`), sem imports e sem dependências.

---

<a id="cego"></a>

## 6. Cego, sham e alocação

### 6.1 Manual × Cega

| Modo | Como a condição é definida | Quando usar |
|---|---|---|
| **Manual** | Você escolhe **Ativa** ou **Sham**. | Teste, demonstração, ajuste de som. |
| **Cega** | O app sorteia **ativa × sham** em blocos balanceados de 2. | Piloto com participantes. |

Em modo cego:

- a condição é sorteada ao iniciar e **não aparece** na tela;
- o código da sessão (`NS-XXXX`) não codifica a condição;
- o visualizador mostra 0,2 Hz para não entregar a resposta;
- os controles estruturais ficam **travados** durante a sessão;
- o registro guarda a condição, mas a lista mostra “cega” até você revelar com o PIN.

### 6.2 Qual sham é usado

| Modo da sessão | Sham cego |
|---|---|
| Binatural | **Silencioso**: remove o offset de Δf; mantém portadora, CFC e ruído. |
| Monaural / híbrido | **Destoante**: troca o envelope por 0,2 Hz, fora das bandas-alvo. |

No modo manual, o botão **Sham** escolhe o sham adequado ao modo atual. Se você trocar
o modo depois, confira o texto de ajuda abaixo do botão.

### 6.3 O que o cego não resolve

Seja honesto no protocolo:

- **sham silencioso é detectável** (a pessoa percebe que não há batimento);
- **sham destoante** ainda tem uma modulação lenta perceptível;
- o app **pergunta** “qual condição você acha que recebeu?” e o script calcula o
  **índice de Bang**, mas o índice é descritivo: com n pequeno, ele não prova que o
  cegamento funcionou;
- o sorteio é balanceado em blocos de 2, mas **não é estratificado por participante**;
- a fila fica no `localStorage` e pode ser lida por quem abrir o DevTools.

O índice de Bang só mede o que o participante **relata**. Ele não corrige um sham
detectável nem substitui um desenho melhor (ex.: sham com estímulo ativo em outra
frequência). O cego do app é uma ajuda operacional, não uma garantia criptográfica.

---

<a id="sessoes"></a>

## 7. Sessões, códigos e PIN

### 7.1 O que acontece ao iniciar

1. Confirme os fones e teste os dois canais. Sem essa confirmação, o botão de início
   fica bloqueado.
2. O app sorteia (ou usa) a condição.
3. Aplica modo, ruído, sham e parâmetros.
4. Cria um registro **imediatamente**, mesmo que a sessão seja interrompida.
5. Gera um código `NS-XXXX` (Crockford base32, sem I/L/O/U).
6. Inicia o timer e o fade-in.

A confirmação de fones vale para **uma sessão**. Ao encerrar, ela é zerada, para que a
próxima sessão não herde um teste que não foi feito.

### 7.2 Durante

- **Encerrar sessão** faz fade-out e marca o fim.
- O timer chega a zero e encerra sozinho.
- Em modo cego, parâmetros e protocolo ficam travados; o volume também fica no painel
  principal, mas o modo participante tem um slider próprio.
- Se a aba dormir ou o celular bloquear, o áudio pode suspender. O tempo é calculado
  pelo relógio de parede no encerramento, não por amostras.
- Durante a sessão, o app tenta manter a tela acesa (Wake Lock) quando o navegador
  suporta. Isso **não** garante áudio em segundo plano: no celular, o som ainda pode
  parar se você trocar de app ou bloquear a tela.

### 7.3 Registro

Cada registro guarda:

- código, participante, início/fim, condição, sham, cego;
- confirmação de fones (`headphones`);
- protocolo, modo, ruído e parâmetros (estado final no modo manual; snapshot inicial no cego);
- duração planejada e decorrida;
- notas, auto-relato (foco/calma/alerta), acurácia e tempo de reação;
- “ouviu o batimento?” (`beatPerceived`) e palpite de condição (`guess`);
- versão do app e o **SHA-256 do worklet** que gerou o estímulo (campo `dspVersion`;
  vazio em registros antigos).

Sessões **interrompidas** (sem `endedAt`) aparecem como “interrompida” e contam como
`interrupted` na telemetria. Uma sessão encerrada antes do tempo tem `endedAt`
preenchido — ela conta como concluída, mas com `elapsedSec` menor.

Se o app encontrar uma sessão que começou e nunca foi encerrada (aba fechada, recarga
ou falha), ele mostra um painel de **sessão sem encerramento** na aba Sessão. Você pode:

- **Finalizar como interrompida** — preenche `endedAt`, limita `elapsedSec` ao tempo
  planejado e adiciona a nota `[sessão interrompida]`;
- **Descartar** — remove o registro (pede confirmação).

A recuperação nunca inventa uma duração maior que a planejada. Se o participante não
completou o protocolo, registre isso nas notas e trate a sessão como irregular na
análise.

### 7.4 PIN

O PIN protege duas ações:

- **revelar condições** no registro;
- **sair do modo participante**.

Ele é armazenado como **SHA-256** de `neurosound:<pin>` (com fallback FNV em contexto
não seguro). Não é autenticação forte: quem tem acesso ao navegador pode limpar a
chave. Ele evita revelação acidental, não um participante determinado.

- Defina o PIN **antes** de entregar a tela.
- Se o PIN for perdido, não há botão de reset. Limpe `neurosound.pin.v1` no
  `localStorage` (DevTools) ou use outro perfil de navegador.
- Ao sair do modo participante sem PIN definido, o app permite definir um novo.

### 7.5 Fluxo guiado pós-sessão

Em sessão cega, o app guia a ordem do fechamento:

1. **Fones** — confirmação feita antes do início.
2. **Sessão** — encerrada.
3. **Batimento** — “Você ouviu o batimento?” respondido.
4. **Palpite** — condição percebida registrada.
5. **Revelar** — só é liberado depois dos passos 3 e 4.

O botão **Revelar condições** fica desabilitado até o batimento e o palpite serem
registrados. Ao clicar, o app salva o resultado antes de pedir o PIN, para que a
resposta não se perca. Em modo manual (não cego), o palpite não se aplica e o fluxo
mostra isso explicitamente.

### 7.6 Revelar condições

Em **Registro de sessões → Revelar condições**, informe o PIN. A revelação é
**global** e temporária: vale para a lista até você clicar em **Ocultar condições** ou
recarregar a página. O PIN não é exigido para exportar; proteja os arquivos.

### 7.7 Relatórios locais (.md)

Dois botões geram Markdown **sem sair do navegador**:

- **Relatório da sessão (.md)** — um arquivo por sessão, com parâmetros, duração,
  fones, batimento, palpite, notas, versão do app e `dspVersion`. Enquanto a sessão
  cega estiver selada, a condição e o tipo de sham ficam ocultos;
- **Relatório do estudo (.md)** — visão geral, sessões por condição, cobertura de
  fones, respostas de batimento e **índice de Bang** por condição.

Os relatórios são **descritivos**: não calculam p-valor, intervalo de confiança nem
tamanho de efeito. A análise inferencial continua no `scripts/analyze_sessions.py`,
com o CSV exportado. Não entregue o relatório do estudo ao participante antes da
revelação — ele mostra a condição verdadeira de todas as sessões.

---

<a id="participante"></a>

## 8. Modo participante

Serve para entregar o computador a alguém sem mostrar protocolo, parâmetros ou
condição.

### 8.1 Antes de entrar

1. Defina o **código do participante** (ex.: `P01`) na aba Sessão, em **Código do
   participante**. Se preferir, clique direto em **Modo participante**: o app abre um
   diálogo para você digitar o código ou gerar um.
2. Escolha protocolo, parâmetros e duração.
3. Encerre qualquer sessão em andamento.
4. Clique em **Modo participante**.
5. Defina um PIN (na primeira vez) ou digite o existente.

O modo participante **força o modo cego**. O código fica no `localStorage` e serve para
parear as sessões ativa × sham; ele não é enviado a servidor.

### 8.2 O que o participante vê

- timer e código da sessão;
- caixa **“Estou usando fones de ouvido e o som sai nos dois lados”**;
- botões **Testar L** e **Testar R** antes do início;
- botão **Iniciar/Encerrar** (bloqueado até a confirmação de fones);
- slider de **Volume** (0–90%);
- aviso de segurança;
- botão **Sair** (exige PIN).

Ele **não** vê condição, parâmetros, protocolo, histórico, diagnóstico ou perfil.

### 8.3 Sair

Clique em **Sair** e informe o PIN. Se houver sessão em andamento, ela é encerrada
antes de voltar ao painel. Sem o PIN, o experimentador não volta ao painel completo —
por isso, teste o PIN antes.

---

<a id="resultados"></a>

## 9. Resultados e auto-relato

Depois de encerrar, o formulário **Resultado da última sessão** aparece:

| Campo | Faixa | Observação |
|---|---|---|
| **Foco** | 0–10 | Auto-relato. |
| **Calma** | 0–10 | Auto-relato. |
| **Alerta** | 0–10 | Auto-relato. |
| **Acurácia da tarefa** | 0–100% | Digitada manualmente. |
| **Tempo de reação** | ms | Digitado manualmente. |
| **Ouviu o batimento?** | Sim / Não / Não sei | Auto-relato; ajuda a separar falha de fone de ausência de efeito. |
| **Qual condição você acha que recebeu?** | Ativa / Sham / Não sei | Pergunte **antes** de revelar; alimenta o índice de Bang. |
| **Notas** | texto | Sono, cafeína, intercorrências. |

Clique em **Salvar resultado**. Para editar uma sessão antiga, use **Resultado** na
lista.

> Pergunte o palpite de condição **antes** de revelar a condição e **antes** de o
> participante ver qualquer histórico. Se ele já sabe a resposta, o índice de Bang não
> mede cegamento — mede memória.

> O auto-relato é **exploratório**. Para a hipótese primária, use uma tarefa externa
> (ex.: N-Back) e registre a acurácia/tempo aqui. O app **não** tem tarefa embutida e
> não valida digitação — confira os números antes de exportar.

---

<a id="dados"></a>

## 10. Perfil, telemetria e dados

### 10.1 Perfil local

A aba **Perfil** guarda, só no `localStorage` deste navegador:

- como quer ser chamado (até 32 caracteres);
- faixa de idade, experiência e objetivo;
- fone usado (até 60 caracteres);
- observações (até 120 caracteres).

Nada disso é enviado na telemetria. Não há conta nem sincronização. O perfil é
opcional.

### 10.2 Telemetria opt-in

**Desligada por padrão.** O envio só acontece quando você clica em **Enviar agora**;
não há envio automático. Também é preciso configurar um endpoint.

```bash
# .env
VITE_TELEMETRY_URL=https://seu-endpoint.example/telemetry
```

Variáveis do Vite são embutidas no build; troque e rebuilde para mudar.

**O que pode ser enviado** (payload `neurosound.telemetry.v1`):

- versão do app e idioma do navegador;
- data/hora do envio;
- contagens: aberturas, sessões iniciadas, diagnósticos executados;
- sessões: total, concluídas, interrompidas, minutos totais, cegas;
- contagem por protocolo, modo, ruído e condição (`active`/`sham`).

**O que nunca é enviado:**

- nome, idade, experiência, objetivo, fone ou observações do perfil;
- código do participante ou da sessão;
- datas de início/fim de cada sessão;
- parâmetros do DSP;
- notas, auto-relato, acurácia ou tempo de reação.

Controles: **Ver prévia**, **Exportar prévia JSON**, **Apagar estatísticas** (remove
contagens e o registro do último envio) e **Apagar tudo** (perfil + sessões +
estatísticas; mantém PIN e código do participante).

O endpoint é um `POST application/json` comum. O projeto **não** inclui servidor,
autenticação, retry ou banco de dados. Se você montar um, trate os dados como
agregados e não peça identificadores.

### 10.3 Exportar e importar

Em **Registro de sessões**:

| Formato | Conteúdo | Uso |
|---|---|---|
| **CSV** | 32 colunas (inclui `headphones`, `beatPerceived`, `guess` e `dspVersion`), BOM UTF-8, CRLF | Python, R, Excel, planilha. |
| **JSON** | `sessions.v1` com todos os campos | Backup e reimportação. |

O CSV ordena por `startedAt` crescente. O JSON preserva os registros e permite
reimportar em outro navegador. A importação:

- aceita uma lista ou um objeto `{ "records": [...] }`;
- filtra registros inválidos;
- faz merge por `id` (o arquivo importado sobrescreve o mesmo `id`);
- **não** pede PIN.

Limites: até **500 registros**; `localStorage` costuma ter ~5 MB. Se a cota estourar,
a gravação falha em silêncio — exporte com frequência.

> **Faça backup.** Limpar dados do site, usar aba anônima ou trocar de navegador
> apaga tudo. O app não tem nuvem.

---

<a id="diagnostico"></a>

## 11. Diagnóstico do sinal

O botão **Executar** renderiza o worklet em `OfflineAudioContext` a **48 kHz e
44,1 kHz** e mede o áudio com FFT. Não depende de fone, placa de som ou volume do
sistema. Leva de 5 a 20 segundos.

| # | Teste | O que verifica | Critério |
|---|---|---|---|
| 1 | Headroom e finitude | Pico e NaN no sinal | pico ≤ 0,98, sem NaN |
| 2 | Offset DC | Média do sinal | < 0,001 |
| 3 | Continuidade de fase | Maior salto entre amostras | ≤ limite analítico |
| 4 | Frequência do batimento | Envelope monaural | 10 Hz ± 0,4 |
| 5 | Diferença interaural | fR − fL no modo binaural | 7 Hz ± 0,3 |
| 6 | ITD fracionário | Atraso entre canais | ±2 amostras, corr > 0,9 |
| 7 | Limitador | Sinal deliberadamente quente | pico ≤ 0,98 |
| 8 | Pureza espectral | Distorção fora da banda | ≤ −35 dB |
| 9 | Coloração do ruído | Centroide marrom × branco | marrom < 0,7 × branco |
| 10 | Identidade mono | Correlação L/R no monaural | > 0,999 |
| 11 | Sham silencioso | Offset interaural | < 0,2 Hz |
| 12 | Sham destoante | Energia em Δf | < 10% do ativo |
| 13 | Fade | Gate em zero | silêncio absoluto |
| 14 | Continuidade a 44,1 kHz | Maior salto entre amostras | ≤ limite analítico |
| 15 | Batimento a 44,1 kHz | Envelope monaural | 10 Hz ± 0,4 |
| 16 | ITD a 44,1 kHz | Atraso entre canais | ±2 amostras, corr > 0,9 |

Se algum teste falhar:

1. anote o nome e o valor medido;
2. tente outro navegador (Chrome/Edge desktop são os mais previsíveis);
3. recarregue e rode de novo;
4. se persistir, abra uma issue com navegador, sistema e o resultado.

O diagnóstico **não** mede o som que chega ao seu tímpano, a resposta do fone, a
polaridade dos canais nem a sua audição.

---

<a id="analise"></a>

## 12. Análise pareada (Python)

O script `scripts/analyze_sessions.py` compara **ativa × sham dentro de cada
participante**. Sem dependências externas (Python 3.8+).

```bash
python scripts/analyze_sessions.py sessoes.csv
python scripts/analyze_sessions.py sessoes.csv --metric focus
python scripts/analyze_sessions.py sessoes.csv --metric reactionMs --lower-is-better
python scripts/analyze_sessions.py sessoes.csv --metric accuracyPct --boot 20000 --seed 7
```

### 12.1 Pré-requisitos dos dados

- coluna `participant` preenchida (ex.: `P01`);
- cada participante com pelo menos uma sessão `active` e uma `sham`;
- a métrica escolhida preenchida nas duas condições.

O script agrupa por participante, tira a média das sessões de cada condição (se
houver mais de uma), calcula Δ = ativa − sham e resume:

| Saída | Significado |
|---|---|
| Δ médio | Diferença média entre condições. |
| IC95% | Bootstrap percentil (2,5%–97,5%) da média. |
| `d_z` | Δ médio / desvio-padrão das diferenças. |
| IC do `d_z` | IC da média dividido pelo DP (aproximação). |
| `p` | Aproximação normal, bilateral. |
| Veredito | Efeito consistente, equivalência ou inconclusivo. |

Critérios do veredito:

- IC do `d_z` inteiro acima de +0,2 → efeito positivo consistente;
- inteiro abaixo de −0,2 → efeito negativo consistente;
- inteiro dentro de ±0,2 → equivalência prática;
- caso contrário → inconclusivo.

### 12.2 Cegamento (índice de Bang)

Depois da análise principal, o script lê as colunas `blind` e `guess` e imprime um
resumo por condição:

```text
Cegamento (indice de Bang):
  active  BI = +0.00  (n=2; 1 corretos, 1 errados, 0 nao sei)
  sham    BI = +0.50  (n=2; 1 corretos, 0 errados, 1 nao sei)
  BI = (corretos - errados) / respostas; 0 = cegamento perfeito; +/-1 = extremo.
```

Regras:

- só entram sessões com `blind=true`;
- **correto** = o palpite coincide com a condição verdadeira;
- **errado** = o palpite aponta para a outra condição;
- **não sei** entra no denominador com 0 (Bang et al., 2004);
- sessões sem resposta ficam fora da conta e são contadas como ausentes.

`BI = 0` é compatível com cegamento perfeito; `BI = +1` significa que todos acertaram.
O índice é **descritivo**: com n pequeno, ele não distingue azar de detecção. Leia junto
com o número de acertos entre os que decidiram.

### 12.3 O que o script não faz

- não corrige múltiplas comparações;
- não imputa dados faltantes;
- não ajusta o efeito pelo índice de cegamento;
- não substitui pré-registro, poder amostral ou revisão por pares;
- o `p` é aproximado; com n pequeno, use o IC e trate como piloto.

O protocolo estima **n ≈ 88** para detectar `d_z` = 0,3 com 80% de poder. Abaixo de
~20, o IC é largo demais para decidir qualquer coisa.

---

<a id="piloto"></a>

## 13. Checklist de um piloto

### 13.1 Antes

- [ ] Leia [`VALIDATION-PROTOCOL.md`](VALIDATION-PROTOCOL.md) e feche a hipótese primária.
- [ ] Defina a métrica primária (ex.: acurácia em N-Back) **antes** de coletar.
- [ ] Defina quantas sessões por participante e em que ordem.
- [ ] Prepare o TCLE e verifique as exigências do CEP/CONEP, se for pesquisa com seres humanos.
- [ ] Preencha o template de [`PREREGISTRATION.md`](PREREGISTRATION.md) e congele a análise.
- [ ] Teste o fone, o volume e o navegador.
- [ ] Rode o diagnóstico e guarde o resultado.
- [ ] Defina o PIN e teste a saída do modo participante.
- [ ] Defina como você vai perguntar o palpite de condição **antes** de revelar qualquer coisa.

### 13.2 Durante

- [ ] Use códigos (`P01`), não nomes.
- [ ] Confirme fones e teste L/R em **cada** sessão.
- [ ] Confirme que o modo cego está ligado.
- [ ] Não comente a condição com o participante.
- [ ] Pergunte “ouviu o batimento?” e o palpite de condição antes de revelar.
- [ ] Registre sono, cafeína, horário e intercorrências nas notas.
- [ ] Encerre se houver desconforto, dor, tontura ou zumbido.

### 13.3 Depois

- [ ] Preencha o resultado de cada sessão.
- [ ] Exporte CSV **e** JSON.
- [ ] Faça backup fora do navegador.
- [ ] Rode a análise pareada.
- [ ] Guarde a versão do app, o resultado do diagnóstico e o `dspVersion` (SHA-256 do
      worklet) junto com os dados.
- [ ] Rode o índice de Bang e registre-o no relatório, mesmo que seja descritivo.

---

<a id="seguranca"></a>

## 14. Segurança auditiva e uso responsável

- **Comece baixo.** O app não mede SPL; o nível real depende do fone, do sistema e da
  distância. O slider de volume não é uma medida de segurança.
- **Não use por mais de 60 minutos seguidos.** O app avisa, mas **não bloqueia**.
- Pare imediatamente se sentir **dor, desconforto, tontura, náusea, zumbido** ou
  mudança de audição.
- Não use dirigindo, operando máquinas ou em situações que exijam atenção.
- Não use como tratamento, diagnóstico ou substituto de acompanhamento profissional.
- Se você tem condição auditiva ou neurológica, ou está grávida, converse com um
  profissional antes.
- Crianças e adolescentes só com supervisão de um adulto responsável.

> O app não é dispositivo médico e não tem aprovação da Anvisa. Nenhuma frase aqui
> deve ser lida como recomendação clínica.

---

<a id="privacidade"></a>

## 15. Privacidade em um minuto

- Tudo fica no `localStorage` do navegador.
- Não há conta, backend, cookies de rastreamento ou analytics.
- A telemetria é **opt-in**, desligada por padrão e **manual**.
- O perfil nunca é enviado.
- A página de apoio (`/apoie.html`) é estática, sem scripts de terceiros e sem
  requisições externas enquanto aberta. O BR Code Pix é gerado no próprio navegador.
- “Apagar tudo” remove perfil, sessões e estatísticas; **não** remove o PIN nem o
  código do participante.

Detalhes, chaves e base legal: [`PRIVACY.md`](PRIVACY.md).

---

<a id="problemas"></a>

## 16. Solução de problemas

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| **Nenhum som** | Aba muda, saída errada, volume do sistema em zero, áudio suspenso. | Confira a saída, o volume e clique em Iniciar de novo. Teste outro app. |
| **“AudioWorklet indisponível”** | Navegador antigo ou contexto não seguro. | Use Chrome/Edge/Firefox/Safari 14.5+ em `https://` ou `localhost`. |
| **“Web Audio API indisponível”** | Navegador sem Web Audio. | Troque de navegador. |
| **Som só de um lado** | Balanceamento do sistema, cabo, fone ou ILD extremo. | Teste o fone em outro app; o app nunca silencia um ouvido (ILD ≤ 4,5 dB). |
| **Chiado** | Ruído intencional ou Bluetooth. | Reduza **Ruído**; teste com cabo; rode o diagnóstico. |
| **Batimento não aparece** | Δf alto em binatural, volume baixo, fone mono. | Use **Monaural** para 40 Hz; aumente o volume aos poucos; confira o fone. |
| **Cliques/estalos** | Troca brusca de parâmetro ou problema de saída. | Rode o diagnóstico (continuidade); evite mudanças extremas ao vivo. |
| **Sessão encerra sozinha** | Timer chegou a zero. | Ajuste a duração antes de iniciar. |
| **Sessão interrompe ao bloquear o celular** | Suspensão de áudio em segundo plano. | Mantenha a tela ligada; o app não tem PWA/background. |
| **PIN esquecido** | Não há reset na UI. | Limpe `neurosound.pin.v1` no DevTools ou use outro perfil. |
| **Dados sumiram** | Aba anônima, limpeza de dados, outro navegador. | Exporte com frequência; importe o JSON. |
| **Importação falha** | JSON inválido ou formato errado. | Use o JSON exportado pelo app; aceita lista ou `{records}`. |
| **Telemetria não envia** | Sem endpoint, CORS, offline ou URL errada. | Configure `VITE_TELEMETRY_URL`, confira a prévia e o console. |
| **Diagnóstico falha** | Navegador/implementação de áudio. | Anote o teste e tente outro navegador desktop. |
| **Volume alto demais** | Sistema/fone. | Reduza no sistema; o app não limita SPL. |

---

<a id="glossario"></a>

## 17. Glossário

| Termo | Significado |
|---|---|
| **aTIS** | *Acoustic Temporal Interference Stimulation*: analogia acústica da interferência temporal. |
| **Batimento binatural** | Diferença de frequência entre os ouvidos, percebida como modulação. |
| **Monaural/isocrônico** | Mesmo tom nos dois ouvidos, ligado/desligado no ritmo do envelope. |
| **CFC** | *Cross-frequency coupling*: envelope lento modulando um rápido (theta–gamma). |
| **ITD** | *Interaural time difference*: atraso entre ouvidos (aqui, ±0,7 ms). |
| **ILD** | *Interaural level difference*: diferença de nível entre ouvidos (aqui, ±4,5 dB). |
| **Sham** | Condição controle sem o componente ativo. |
| **Cego** | A condição é oculta do participante e do registro até a revelação. |
| **d_z** | Efeito padronizado dentro do participante (Δ médio / DP das diferenças). |
| **IC95%** | Intervalo de confiança de 95%. |
| **Bootstrap** | Reamostragem para estimar o IC. |
| **SPL** | *Sound pressure level*: nível de pressão sonora; o app **não** mede. |
| **BR Code** | Padrão EMV do Pix (copia e cola), com CRC16. |

---

<a id="limitacoes"></a>

## 18. Limitações conhecidas

- Não é dispositivo médico; não há SPL, audiometria, calibração de fone ou teste de
  polaridade absoluta. O teste L/R confirma roteamento, não polaridade.
- Não há tarefa cognitiva embutida; acurácia e tempo de reação são digitados.
- Sham silencioso/destoante não é indistinguível. O palpite é registrado e o índice de
  Bang é calculado, mas continua descritivo: cegamento não é garantido.
- O sorteio é balanceado em blocos de 2, não estratificado por participante.
- O `localStorage` é legível por scripts da mesma origem; o PIN não é autenticação
  forte.
- Não há PWA, áudio em segundo plano, sincronização, backend ou backup automático.
- O selo de taxa de amostragem mostra a taxa do dispositivo depois do início; o harness
  offline cobre 48 kHz e 44,1 kHz, mas não mede a taxa real durante a sessão.
- O app não replica o tTIS elétrico, não faz tFUS/LIFU e não estimula seletivamente estruturas profundas. A “direção” é perceptual.

Roadmap e estado real: [`README.md`](../README.md#limitacoes).

---

<a id="apoio"></a>

## 19. Apoio

O app é gratuito, sem anúncios e sem paywall. Se ele ajudou, você pode apoiar a
manutenção em **Apoiar o projeto** (rodapé) ou em `/apoie.html`.

O apoio é voluntário e **não compra** influência sobre resultados, prioridade
científica ou menção em publicação. Detalhes: [`SUPPORT.md`](SUPPORT.md).

---

## 20. Documentos relacionados

| Documento | Para quê |
|---|---|
| [`README.md`](../README.md) | Visão geral, stack, instalação e arquitetura. |
| [`PRIVACY.md`](PRIVACY.md) | Dados, payload, retenção e LGPD. |
| [`SUPPORT.md`](SUPPORT.md) | Apoio, configuração da página e limites. |
| [`VALIDATION-PROTOCOL.md`](VALIDATION-PROTOCOL.md) | Desenho do estudo, poder, tarefas e análise. |
| [`REFERENCES.md`](REFERENCES.md) | Estudos, desenho, achados e limites. |
| [`PREREGISTRATION.md`](PREREGISTRATION.md) | Template de pré-registro e mapeamento CONSORT-piloto. |
| [`DISCOVERY.md`](DISCOVERY.md) | Como não se enganar ao testar. |
| [`SCOPE.md`](SCOPE.md) | O que está dentro e fora do escopo. |
| [`DECISIONS.md`](DECISIONS.md) | Correções da v1 → v2 e as camadas de método v1.2 e engenharia v1.3. |
| [`ROADMAP.md`](ROADMAP.md) | Plano priorizado e critérios de conclusão. |
| [`RELEASING.md`](RELEASING.md) | Tag, release e DOI no Zenodo. |

---

<p align="center">
  <sub>NeuroSound · aTIS v1.3 · protótipo de pesquisa · sem claims clínicos</sub>
</p>
