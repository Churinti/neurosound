<a id="topo"></a>

<p align="center">
  <img
    src="docs/assets/neurosound-logo.png"
    alt="NeuroSound — aTIS: cérebro estilizado com ondas sonoras e anéis, sobre fundo escuro"
    width="720"
  />
</p>

# 🎧 NeuroSound — aTIS

**Sintetizador neuroacústico em tempo real para pesquisa:** batimentos binaurais, modulação monaural isocrônica, acoplamento theta–gamma, ITD fracionário, sham, sorteio cego e registro de sessões — com um harness que mede o áudio renderizado por FFT.

[![Versão](https://img.shields.io/badge/vers%C3%A3o-1.3.0-5eead4?style=flat-square)](#identidade)
[![Demo](https://img.shields.io/badge/demo-neurosound.singularislabs.com.br-5eead4?style=flat-square)](https://neurosound.singularislabs.com.br/)
[![Status](https://img.shields.io/badge/status-prot%C3%B3tipo%20de%20pesquisa-fbbf24?style=flat-square)](#ciencia)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178c6?style=flat-square&logo=typescript&logoColor=white)](#stack)
[![Svelte](https://img.shields.io/badge/Svelte-5.60-ff3e00?style=flat-square&logo=svelte&logoColor=white)](#stack)
[![Vite](https://img.shields.io/badge/Vite-8.4.1-646cff?style=flat-square&logo=vite&logoColor=white)](#stack)
[![Node](https://img.shields.io/badge/Node-20.19%2B%20%7C%2022.12%2B-339933?style=flat-square&logo=node.js&logoColor=white)](#pre-requisitos)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-5eead4?style=flat-square)](LICENSE)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088ff?style=flat-square)](.github/workflows/ci.yml)
[![Backend](https://img.shields.io/badge/backend-nenhum-8d9db6?style=flat-square)](#api)
[![Apoiar](https://img.shields.io/badge/apoie-Pix%20%7C%20BMC-ff69b4?style=flat-square)](docs/SUPPORT.md)

> **Protótipo de pesquisa.** Não é dispositivo médico, não tem registro na Anvisa e não faz claims clínicos. O efeito de estimulação acústica é sutil, difuso e individualmente variável. Não substitui tratamento e não aumenta inteligência.

**Português (BR)** · [English](README.en.md)

> ▶️ **Demo:** **[https://neurosound.singularislabs.com.br/](https://neurosound.singularislabs.com.br/)**
> — abre no navegador, funciona sem instalar e pede um clique para iniciar o áudio. Use fones e
> comece com volume baixo.

> 📖 **Primeira vez?** O [guia de uso completo](docs/HELP.md) explica cada controle, o
> modo participante, a exportação e a análise estatística. No app, o atalho **Ajuda**
> (barra superior e rodapé) abre uma versão rápida em `/ajuda.html`.

> 💚 **Apoio voluntário.** O app é gratuito, sem anúncios e sem paywall. Se ele ajudou no
> seu estudo, você pode [apoiar o projeto](docs/SUPPORT.md) via Pix ou
> [Buy Me a Coffee](https://buymeacoffee.com/cervejahulc). O apoio **não compra** influência
> sobre resultados, prioridade científica ou menção em publicação.

---

<a id="indice"></a>

## 🧭 Sumário

- [1. Identidade do projeto](#identidade)
- [2. Tecnologias e stack](#stack)
- [3. Arquitetura](#arquitetura)
- [4. Funcionalidades](#funcionalidades)
- [5. Pré-requisitos e dependências](#pre-requisitos)
- [6. Instalação e configuração](#instalacao)
- [7. Como rodar o projeto](#rodar)
- [8. Testes](#testes)
- [9. API e endpoints](#api)
- [10. Scripts disponíveis](#scripts)
- [11. Contribuição](#contribuicao)
- [12. Licença](#licenca)
- [13. Modelo de distribuição e apoio](#distribuicao)
- [14. Limitações e roadmap](#limitacoes)
- [15. Documentação](#documentacao)
- [16. Aviso científico](#ciencia)
- [17. Referências](#referencias)
- [Guia de uso completo (HELP)](docs/HELP.md)

---

<a id="identidade"></a>

## 🎯 1. Identidade do projeto

| Campo | Valor |
|---|---|
| **Nome real** | NeuroSound (`package.json` → `"name": "neurosound"`) |
| **Subtítulo** | aTIS — Acoustic Temporal Interference Stimulation |
| **Versão** | `1.3.0` |
| **Tipo** | Aplicação web (SPA) de página única, local-first |
| **Idioma da interface** | Português do Brasil (`pt-BR`) |
| **Status** | Protótipo de pesquisa; não é produto médico nem comercial |
| **Repositório** | [`github.com/Churinti/neurosound`](https://github.com/Churinti/neurosound) |
| **Demo** | [`neurosound.singularislabs.com.br`](https://neurosound.singularislabs.com.br/) |
| **Licença** | AGPL-3.0-or-later (ver [seção 12](#licenca)) |

### O problema que ele resolve

Sintetizadores de batimentos binaurais costumam ser caixas-pretas: não se sabe qual frequência foi realmente entregue, qual foi o nível, se houve clique, nem se o “sham” era de fato um controle. O NeuroSound existe para tornar o estímulo **reprodutível e auditável**:

- o DSP é explícito e testado contra o áudio renderizado;
- cada sessão grava os 9 parâmetros do DSP (estado final no modo manual; snapshot inicial no cego);
- o modo cego sorteia a condição e a oculta;
- a análise pareada ativa × sham é feita por um script sem dependências.

### Para quem é

- pesquisadores que querem um piloto controlado de estimulação acústica;
- experimentadores que precisam de sham, cegamento e registro;
- desenvolvedores de áudio interessados em Web Audio + AudioWorklet;
- curiosos que querem entender o que esses estímulos fazem — e o que não fazem.

<!-- inferido: o público-alvo não está formalizado em um documento de produto; foi inferido a partir de README, SCOPE.md e VALIDATION-PROTOCOL.md. -->

### O que ele é — e o que não é

| É | Não é |
|---|---|
| Sintetizador de precisão com protocolos, sham e diagnóstico | Dispositivo médico ou terapia |
| Ferramenta de pesquisa com registro e análise pareada | Prova de “entrainment” cortical |
| Analogia de engenharia do tTIS | Replicação física do tTIS elétrico |
| App local-first, sem conta e sem backend | Produto SaaS ou serviço de assinatura |

### Interface

<p align="center">
  <a href="https://neurosound.singularislabs.com.br/">
    <img
      src="docs/assets/neurosound-screenshot.png"
      alt="Captura da tela principal do NeuroSound: campo acústico, protocolos, transporte, análise e parâmetros"
      width="100%"
    />
  </a>
  <br />
  <sub>Tela principal — <a href="https://neurosound.singularislabs.com.br/">abra a demo</a> e ouça com volume baixo.</sub>
</p>

<p align="center">
  <img
    src="docs/assets/neurosound-field.gif"
    alt="Animação do campo acústico: o foco do envelope varre a cabeça da esquerda para a direita, com anéis de batimento"
    width="640"
  />
  <br />
  <sub>Campo acústico em loop de 2,5 s (envelope de 2 Hz, movimento de 0,4 Hz).</sub>
</p>

---

<a id="stack"></a>

## 🧱 2. Tecnologias e stack

| Camada | Tecnologia | Versão | Papel |
|---|---|---|---|
| UI | **Svelte 5** (runes) | `^5.60.0` | Componentes reativos, estado local |
| Build/dev server | **Vite** | `^8.4.1` | Bundling, HMR, build estático |
| Plugin Svelte | `@sveltejs/vite-plugin-svelte` | `^7.3.2` | Compilação Svelte no Vite |
| Linguagem | **TypeScript** | `^6.0.3` | Tipagem estrita (`strict: true`) |
| Checagem | `svelte-check` | `^4.7.9` | Diagnóstico de tipos em `.svelte`/`.ts` |
| Testes | **Vitest** | `^5.1.2` | Testes unitários de domínio (DSP, sessões, perfil) |
| Áudio | **Web Audio API / AudioWorklet** | nativo do navegador | Síntese em tempo real |
| Visualização | Canvas 2D + `AnalyserNode` | nativo | Campo acústico, escopo e medidores |
| Persistência | `localStorage` | nativo | Sessões, perfil, PIN, estatísticas |
| Análise | **Python 3** (biblioteca padrão) | 3.8+ | Script pareado ativa × sham |
| Banco de dados | — | — | **Não existe** |
| Backend | — | — | **Não existe** |
| Docker | — | — | **Não existe** |
| CI/CD | **GitHub Actions** | workflow versionado | `npm ci`, `check`, `test`, `build` e `py_compile` |
| Serviços externos | — | — | Nenhum obrigatório; telemetria é opcional |

### Dependências declaradas

```json
{
  "devDependencies": {
    "@sveltejs/vite-plugin-svelte": "^7.3.2",
    "@types/node": "^26.6.11",
    "svelte": "^5.60.0",
    "svelte-check": "^4.7.9",
    "typescript": "^6.0.3",
    "vite": "^8.4.1",
    "vitest": "^5.1.2"
  }
}
```

> Não há `dependencies` de produção: tudo o que a aplicação usa em runtime é código do próprio projeto ou API do navegador. O bundle final é estático.

---

<a id="arquitetura"></a>

## 🏗️ 3. Arquitetura

### Padrão

**SPA local-first, sem SvelteKit**, com separação em três camadas:

1. **Apresentação** — componentes Svelte (`src/components/*`) e `App.svelte`.
2. **Domínio/estado** — `src/lib/*`: protocolos, engine de áudio, sessões, perfil, análise.
3. **DSP** — `public/atis-processor.js`, um AudioWorklet autocontido (sem imports), servido verbatim.

Não há MVC, Clean Architecture ou Hexagonal formal. A arquitetura é deliberadamente pequena: um app de pesquisa, não um produto multi-tenant.

### Árvore de diretórios comentada

```text
Projeto Neurosound/
├── index.html                  # Shell HTML; monta #app e carrega src/main.ts
├── package.json                # Nome, versão, scripts e devDependencies
├── package-lock.json           # Lockfile do npm
├── vite.config.ts              # Porta 5173, host: true, target es2022
├── svelte.config.js            # vitePreprocess()
├── tsconfig.json               # strict, ES2022, moduleResolution bundler
├── .env.example                # VITE_TELEMETRY_URL (vazio por padrão)
├── .gitignore                  # node_modules, dist, .vite, logs, .env
├── LICENSE                     # AGPL-3.0 (texto oficial)
├── .github/
│   └── workflows/
│       └── ci.yml              # check + build + py_compile no GitHub Actions
│
├── public/
│   ├── atis-processor.js       # AudioWorkletProcessor: DSP completo, sem imports
│   ├── ajuda.html              # Ajuda rápida estática, aberta pelo atalho Ajuda
│   ├── apoie.html              # Página de apoio (Pix/Buy Me a Coffee/institucional), sem scripts externos
│   └── favicon.svg             # Ícone da aba, derivado da marca do app
│
├── src/
│   ├── main.ts                 # mount(App) no #app
│   ├── App.svelte              # Estado global, abas, modo participante, transporte
│   ├── app.css                 # Design system, layout, componentes visuais
│   ├── vite-env.d.ts           # Tipos do Vite
│   │
│   ├── components/
│   │   ├── HeadStage.svelte    # Canvas do campo acústico (foco do envelope)
│   │   ├── Scope.svelte        # Analisador espectral (FFT)
│   │   ├── Slider.svelte       # Controle com unidade e formatação
│   │   ├── Diagnostics.svelte  # UI do harness de 16 testes
│   │   ├── Sessions.svelte     # Histórico, PIN, CSV/JSON, avaliação pós-sessão
│   │   ├── Profile.svelte      # Perfil local + telemetria opt-in + dados
│   │   ├── ParticipantView.svelte # Tela mínima do participante
│   │   └── PinDialog.svelte    # Modal de PIN para entrar/sair do modo participante
│   │
│   └── lib/
│       ├── protocols.ts        # Tipos, ranges, 5 protocolos, DEFAULT_PARAMS
│       ├── engine.ts           # AtisEngine: AudioContext, worklet, fade, meters
│       ├── analysis.ts         # FFT, envelope, correlação, centroide, etc.
│       ├── selftest.ts         # 16 diagnósticos em OfflineAudioContext (48 e 44,1 kHz)
│       ├── session.ts          # Sorteio cego, códigos, PIN, persistência, CSV/JSON
│       ├── worklet.ts          # SHA-256 do worklet carregado (proveniência)
│       └── profile.ts          # Perfil, estatísticas, payload e envio opt-in
│
├── scripts/
│   ├── analyze_sessions.py     # Análise pareada ativa × sham (sem dependências)
│   └── worklet-hash.mjs        # Imprime o SHA-256 do worklet (Node)
│
└── docs/
    ├── assets/
    │   ├── neurosound-logo.png       # Logo usado no README
    │   ├── neurosound-screenshot.png # Captura da interface principal
    │   └── neurosound-field.gif      # Campo acústico em loop (2,5 s)
    ├── DECISIONS.md            # Correções da v1 → v2, com justificativa técnica
    ├── DISCOVERY.md            # Como descobrir se algo funciona (e como não se enganar)
    ├── HELP.md                 # Guia de uso completo (controles, sessões, análise)
    ├── PRIVACY.md              # O que é armazenado, enviado e como apagar
    ├── SCOPE.md                # Dentro/fora de escopo (inclui taVNS)
    ├── SUPPORT.md              # Modelo de apoio, configuração da página e limites
    ├── VALIDATION-PROTOCOL.md  # Desenho do estudo, poder, cegamento, análise
    ├── ideia0.txt              # Conversa original
    ├── NeuroSound-SDD.txt      # SDD v1 (histórico)
    └── tTIS-review.pdf         # Referência local (não versionada; ver aviso na seção 12)
```

### Fluxo principal

```text
Usuário
  │
  ├─ escolhe protocolo/modo/parâmetros
  │        │
  │        ▼
  │   App.svelte (estado Svelte 5)
  │        │
  │        ├─ AtisEngine.applyParams() ──► AudioParam.setTargetAtTime()
  │        │                                  │
  │        │                                  ▼
  │        │                         atis-processor.js (DSP)
  │        │                                  │
  │        │                                  ├─► AnalyserNode ─► Scope/meters
  │        │                                  └─► destination (fones)
  │        │
  │        ├─ startSession() ──► session.ts ──► localStorage
  │        │        │
  │        │        └─ modo cego: nextCondition() (fila balanceada)
  │        │
  │        └─ encerra ──► updateRecord() ──► CSV/JSON ──► analyze_sessions.py
  │
  └─ aba Perfil ──► profile.ts ──► localStorage
                         │
                         └─ (opt-in + endpoint) ──► POST JSON agregado
```

### Decisões de arquitetura

| Decisão | Motivo |
|---|---|
| Worklet autocontido em `public/` | Pode ser carregado por `AudioContext` e `OfflineAudioContext` sem bundler |
| Sem SvelteKit | Não há rotas, SSR ou backend; uma SPA estática basta |
| Estado em `$state` no `App.svelte` | O app é pequeno; stores globais seriam cerimônia desnecessária |
| `setTargetAtTime` em todo parâmetro | Evita descontinuidade mesmo com 60 eventos/s da UI |
| Limiter por amostra no worklet | O limitador por bloco da v1 deixava o primeiro transiente passar |
| Persistência em `localStorage` | Zero infraestrutura; adequado a piloto, não a dados sensíveis |
| Análise em Python separado | O navegador não é lugar para estatística reproduzível |

---

<a id="funcionalidades"></a>

## ✨ 4. Funcionalidades

### 4.1 Síntese e DSP

| Recurso | Descrição |
|---|---|
| Batimento binaural | Portadoras L/R com offset de Δf; o batimento é resolvido no tronco encefálico |
| Modulação monaural | Envelope isocrônico gerado por acumulador de fase próprio |
| Modo híbrido | Batimento de 40 Hz aninhado em ciclos theta (6 Hz) |
| CFC theta–gamma | Profundidade e frequência de acoplamento ajustáveis |
| ITD fracionário | Atraso interaural de até ±0,7 ms com interpolação linear |
| ILD suave | Movimento espacial limitado a ±4,5 dB (nunca silencia uma orelha) |
| Ruído | Rosa, marrom ou branco; geradores independentes por orelha |
| Limiter | Por amostra, ataque 1 ms, release 150 ms, soft clip `tanh` |
| Fade | Fade-in de 2 s e fade-out de 1,2 s; gate de silêncio absoluto |
| Timer | 10, 20 ou 30 min; encerra automaticamente |

### 4.2 Protocolos

| ID | Nome | Banda | Modo | Sessão | Evidência | Racional |
|---|---|---|---|---|---|---|
| `focus` | Foco | Gamma 40 Hz | Monaural | 20 min | ASSR estabelecido | 40 Hz isocrônico gera ASSR robusto; binaural acima de ~30 Hz é frágil |
| `flow` | Fluxo | Alpha 10 Hz | Binaural | 20 min | Limitada | 10 Hz é onde o complexo olivar resolve fase com precisão |
| `learn` | Aprender | Theta–Gamma 6/40 | Híbrido | 25 min | Base teórica | Aninha 40 Hz em ciclos de 6 Hz (modelo theta–gamma) |
| `calm` | Calma | Theta 6 Hz | Binaural | 15 min | Limitada | Portadora de 180 Hz na faixa de máxima sensibilidade a ITD |
| `sleep` | Sono | Delta 2 Hz | Binaural | 30 min | Não estabelecido | Portadora baixa (150 Hz) + ruído marrom para reduzir fadiga |

O selo aparece na interface, junto do racional. A nota completa e os DOIs estão em
[`docs/REFERENCES.md`](docs/REFERENCES.md).

### 4.3 Modo cego e registro de sessões

- **Sorteio balanceado:** fila persistida em blocos de 2 (um `active`, um `sham`), garantindo equilíbrio a cada duas sessões.
- **Código de sessão aleatório:** `NS-XXXX` em Crockford base32; não codifica a condição.
- **Condição oculta:** a UI mostra “sessão cega”, não “ativa/sham”.
- **Controles travados:** protocolo, modo manual/cego, duração e condição ficam congelados enquanto a sessão roda; no modo cego, os parâmetros de DSP também ficam inertes.
- **PIN de experimentador:** hash SHA-256 no `localStorage`; protege contra revelação/saída acidental, não é segurança forte.
- **Registro completo:** condição, sham, confirmação de fones, protocolo, modo, ruído, 9 parâmetros, início/fim/duração, auto-relato, acurácia, TR, “ouviu o batimento?”, palpite de condição, notas e o **SHA-256 do worklet** que gerou o estímulo.
- **Parâmetros ao vivo:** no modo manual, o registro guarda o estado final do DSP ao encerrar; no modo cego, guarda o snapshot inicial. O CSV é um retrato, não uma série temporal.
- **Exportação:** CSV (32 colunas, incluindo `headphones`, `beatPerceived`, `guess` e `dspVersion`) para análise; JSON para backup/reimportação.
- **Reuso:** botão **Carregar** restaura qualquer configuração; **Resultado** reabre o formulário de desfecho de uma sessão antiga.
- **Sessões abandonadas:** um registro sem `endedAt` (fechou a aba sem encerrar) permanece no histórico como “interrompida”.

### 4.4 Análise pareada

O script `scripts/analyze_sessions.py`:

- agrupa por `participant`;
- tira a média de cada condição (`active` × `sham`);
- calcula Δ, IC95% por bootstrap, `d_z` e p aproximado;
- emite um veredito de equivalência prática (±0,2);
- calcula o **índice de cegamento de Bang** por condição, usando o palpite registrado;
- avisa quando n < 20 e quando n < 88 (poder do protocolo).

### 4.5 Perfil e privacidade

- Campos opcionais: nome de exibição, faixa de idade, experiência, objetivo, fone, observações.
- **Nunca enviados** na telemetria; ficam só no `localStorage`.
- **Telemetria opt-in, desligada por padrão.** Nada é enviado sem a chave ligada e `VITE_TELEMETRY_URL` configurado.
- **Prévia exata** do payload antes de enviar; exportação JSON como alternativa.
- **Apagar estatísticas** e **apagar tudo** (perfil + sessões + estatísticas).
- Exportação completa (perfil + sessões) em JSON.

### 4.6 Modo participante

- Tela cheia e mínima: timer, iniciar/encerrar, volume e código da sessão.
- **Confirmação de fones + teste L/R** antes de liberar o início; o resultado fica no registro.
- **Força o modo cego** ao entrar.
- **Não mostra** condição, parâmetros, análise, histórico ou abas.
- **Saída exige PIN** de experimentador; se não houver PIN, ele é definido na entrada.
- Se o participante sair no meio, a sessão é encerrada e registrada.
- O volume é o único controle ajustável; o valor final é gravado no registro.

### 4.7 Diagnóstico e visualização

- **16 testes** rodando o worklet real em `OfflineAudioContext`, a 48 kHz e 44,1 kHz (ver [seção 8](#testes)).
- **HeadStage:** canvas do campo acústico, foco do envelope e portadoras.
- **Scope:** espectro de 30 Hz a 8 kHz via `AnalyserNode`.
- **Medidores:** RMS e pico em dBFS.
- **Aviso de segurança:** volume, SPL não medido, limite de 60 min.

---

<a id="pre-requisitos"></a>

## ✅ 5. Pré-requisitos e dependências

| Requisito | Versão mínima | Observação |
|---|---|---|
| **Node.js** | 20.19+ ou 22.12+ | Requisito do Vite 8; não há `engines` no `package.json` <!-- inferido --> |
| **npm** | 10+ | Vem com o Node; o projeto usa `package-lock.json` <!-- inferido --> |
| **Navegador** | Chrome/Edge/Firefox recentes; Safari 14.5+ | Precisa de `AudioWorklet` (mensagem de erro do `engine.ts`) |
| **Fones de ouvido** | — | O estímulo depende de entrega binaural |
| **Python** | 3.8+ | Apenas para `scripts/analyze_sessions.py`; biblioteca padrão |
| **Banco de dados** | — | Não se aplica |
| **Serviços externos** | — | Nenhum obrigatório |
| **Docker** | — | Não se aplica |

> O app não mede SPL. O volume seguro depende do fone, da sensibilidade e do volume do sistema. Calibre manualmente e comece baixo.

---

<a id="instalacao"></a>

## ⚙️ 6. Instalação e configuração

### 6.1 Instalar dependências

```bash
npm install
```

### 6.2 Configurar variáveis de ambiente

O único arquivo de ambiente previsto é `.env` (o exemplo está em `.env.example`).

**Linux/macOS:**

```bash
cp .env.example .env
```

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `VITE_TELEMETRY_URL` | Não | vazio | URL que recebe `POST application/json` com estatísticas agregadas. Vazio = envio desativado; a aba Perfil ainda exporta JSON. |

Exemplo de `.env`:

```dotenv
VITE_TELEMETRY_URL=https://seu-coletor.example/neurosound/telemetry
```

> Sem `VITE_TELEMETRY_URL`, o botão **Enviar agora** fica desativado. A telemetria também precisa estar ligada na aba Perfil — e começa desligada.

### 6.3 Banco de dados

Não há banco de dados, migração, ORM ou seed. A persistência é o `localStorage` do navegador. Para “resetar” o app, use **Perfil → Seus dados → Apagar tudo** ou limpe as chaves `neurosound.*` no devtools.

---

<a id="rodar"></a>

## ▶️ 7. Como rodar o projeto

### Desenvolvimento

```bash
npm run dev
```

O Vite sobe em `http://localhost:5173` (porta e `host: true` definidos em `vite.config.ts`).

### Build de produção

```bash
npm run build
```

O resultado vai para `dist/` (HTML + CSS + JS estáticos).

### Pré-visualizar o build

```bash
npm run preview
```

### Deploy

O deploy público é automático: todo push em `main` dispara o workflow
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), que roda `npm run check` e
`npm test`, builda na raiz (`BASE_PATH` vazio) e publica em **GitHub Pages**, com o domínio
customizado definido em `public/CNAME`:

**https://neurosound.singularislabs.com.br/**

O DNS do subdomínio é um `CNAME` para `churinti.github.io`, e o certificado HTTPS é emitido pelo
GitHub Pages. O `base` do Vite vem de `BASE_PATH` (vazio = `/`, usado na demo e no dev local). O
workflow também valida que `dist/atis-processor.js`, `dist/ajuda.html`, `dist/apoie.html` e
`dist/CNAME` existem antes de publicar. Para outro host estático, basta buildar sem `BASE_PATH` e
servir `dist/`.

Não há Docker, função serverless ou banco.

### Docker

Não aplicável. O repositório não contém `Dockerfile` nem `docker-compose.yml`.

---

<a id="testes"></a>

## 🧪 8. Testes

### 8.1 Checagem de tipos

```bash
npm run check
```

Executa `svelte-check --tsconfig ./tsconfig.json`. Estado atual: **0 erros, 0 avisos**.

### 8.2 Testes unitários

```bash
npm test
```

Executa `vitest run` sobre os módulos de domínio. Estado atual: **35 testes, 4 arquivos, todos verdes**.

| Arquivo | Cobre |
|---|---|
| `src/lib/analysis.test.ts` | FFT, espectro, envelope, decimação, correlação e casos-limite (n=0/1, `decimate(x, 0)`, sobreposição vazia) |
| `src/lib/session.test.ts` | Normalização e limites de importação, alocação cega balanceada, PIN, CSV/JSON, colunas de método (`headphones`, `beatPerceived`, `guess`), recuperação de sessão órfã e remoção de registro |
| `src/lib/profile.test.ts` | Telemetria agregada, opt-in, timeout e payload sem dados pessoais |
| `src/lib/report.test.ts` | Relatório por sessão (condição oculta enquanto selada), relatório do estudo e índice de Bang descritivo |

Use `npm run test:watch` para o modo interativo durante o desenvolvimento.

### 8.3 Testes ponta a ponta (E2E)

```bash
npx playwright install chromium   # uma vez
npm run test:e2e
```

O Playwright roda contra o build de produção servido por `vite preview` e cobre o gate de fones, o guardrail de 30 Hz, o ciclo de sessão, o fluxo pós-sessão cego, a recuperação de órfã, o relatório do estudo e o modo participante. Estado atual: **6 testes, todos verdes**. Use `npm run test:e2e:ui` para o modo interativo.

### 8.4 Build

```bash
npm run build
```

Valida a compilação de produção. Estado atual: build conclui com sucesso.

### 8.5 Diagnóstico de áudio no app

Abra o app, role até **Diagnóstico do sinal** e clique em **Executar**. Os 16 testes renderizam o worklet real em `OfflineAudioContext` a **48 kHz e 44,1 kHz** e medem o resultado:

| # | ID | Teste | Critério |
|---|---|---|---|
| 1 | `headroom` | Headroom e finitude | pico ≤ 0,98, sem NaN |
| 2 | `dc` | Offset DC | < 0,001 |
| 3 | `continuity` | Continuidade de fase (sem cliques) | Δ ≤ limite analítico |
| 4 | `beat-mono` | Frequência do batimento (envelope) | Δf ± 0,4 Hz |
| 5 | `binaural-offset` | Diferença interaural de frequência | Δf ± 0,3 Hz |
| 6 | `itd` | ITD fracionário | lag esperado ± 2 amostras, corr > 0,9 |
| 7 | `limiter` | Limitador de saída | pico ≤ 0,98 |
| 8 | `purity` | Pureza espectral | fora de banda ≤ −35 dB |
| 9 | `noise-colour` | Coloração do ruído | centroide marrom < 0,7 × branco |
| 10 | `mono-identity` | Identidade estéreo no modo monaural | correlação > 0,999 |
| 11 | `sham-silent` | Sham silencioso | \|fR − fL\| < 0,2 Hz |
| 12 | `sham-detuned` | Sham destoante | energia em Δf < 10% do ativo |
| 13 | `fade` | Gate de fade-in/out | silêncio absoluto (< 1e-6) |
| 14 | `continuity-44k` | Continuidade de fase a 44,1 kHz | Δ ≤ limite analítico |
| 15 | `beat-mono-44k` | Batimento monaural a 44,1 kHz | Δf ± 0,4 Hz |
| 16 | `itd-44k` | ITD fracionário a 44,1 kHz | lag esperado ± 2 amostras, corr > 0,9 |

### 8.6 Teste manual da análise

O script foi validado com CSV sintético e com CSV exportado pelo app. Exemplo:

```bash
python scripts/analyze_sessions.py sessoes.csv --metric accuracyPct --boot 2000
```

### 8.7 O que não existe

- Não há relatório de cobertura.
- O diagnóstico de áudio é executado sob demanda no navegador, não no `npm run build`.
- Os testes E2E usam `--mute-audio` e não medem o áudio renderizado; essa verificação continua sendo o diagnóstico de 16 testes.
- O CI cobre tipos, testes unitários, build, E2E e o script Python.

O workflow está em [`.github/workflows/ci.yml`](.github/workflows/ci.yml) e roda em `push` para `main`, pull requests e execução manual.

---

<a id="api"></a>

## 🔌 9. API e endpoints

### 9.1 API da aplicação

**Não existe.** O app é uma SPA estática, sem servidor, rotas HTTP, autenticação ou banco. Toda a lógica roda no navegador.

### 9.2 Contrato de telemetria (opcional)

O único endpoint possível é o configurado em `VITE_TELEMETRY_URL`. O app não inclui o servidor.

| Método | URL | Content-Type | Autenticação | Corpo |
|---|---|---|---|---|
| `POST` | valor de `VITE_TELEMETRY_URL` | `application/json` | nenhuma | payload agregado abaixo |

- Sucesso: qualquer resposta `2xx`.
- Falha: resposta não `2xx` gera erro na UI e não atualiza o “último envio”.
- Sem cookies, sem headers de identificação, sem parâmetros de query.

Exemplo de corpo:

```json
{
  "schema": "neurosound.telemetry.v1",
  "appVersion": "1.3.0",
  "generatedAt": "2026-12-03T18:00:00.000Z",
  "locale": "pt-BR",
  "stats": {
    "appOpens": 12,
    "diagnosticsRuns": 3,
    "sessionsStarted": 8
  },
  "sessions": {
    "total": 8,
    "completed": 7,
    "interrupted": 1,
    "totalMinutes": 140,
    "blind": 6,
    "byProtocol": { "focus": 5, "flow": 3 },
    "byMode": { "monaural": 6, "binaural": 2 },
    "byNoise": { "pink": 8 },
    "byCondition": { "active": 4, "sham": 4 }
  }
}
```

> O payload **não** inclui perfil, código de participante, código de sessão, datas de sessão, parâmetros, notas, auto-relato ou resultados. Detalhes em [`docs/PRIVACY.md`](docs/PRIVACY.md).

---

<a id="scripts"></a>

## 🛠️ 10. Scripts disponíveis

### 10.1 `package.json`

| Script | Comando | O que faz |
|---|---|---|
| `npm run dev` | `vite` | Servidor de desenvolvimento com HMR na porta 5173 |
| `npm run build` | `vite build` | Build de produção em `dist/` |
| `npm run preview` | `vite preview` | Serve o build de produção localmente |
| `npm run check` | `svelte-check --tsconfig ./tsconfig.json` | Checagem de tipos e acessibilidade |
| `npm test` | `vitest run` | Testes unitários (execução única) |
| `npm run test:watch` | `vitest` | Testes unitários em modo watch |
| `npm run hash:worklet` | `node scripts/worklet-hash.mjs` | Imprime o SHA-256 do worklet em `public/` |

### 10.2 Análise de sessões

```bash
python scripts/analyze_sessions.py <csv> [opções]
```

| Opção | Padrão | Descrição |
|---|---|---|
| `csv` | — | CSV exportado pelo NeuroSound |
| `--metric` | `accuracyPct` | Coluna numérica: `accuracyPct`, `reactionMs`, `focus`, `calm`, `alert` |
| `--boot` | `10000` | Reamostragens bootstrap |
| `--seed` | `42` | Semente do bootstrap |
| `--lower-is-better` | desligado | Inverte o sinal (ex.: tempo de reação) |

Exemplos:

```bash
# desfecho primário
python scripts/analyze_sessions.py sessoes.csv --metric accuracyPct

# tempo de reação (menor é melhor)
python scripts/analyze_sessions.py sessoes.csv --metric reactionMs --lower-is-better

# auto-relato exploratório
python scripts/analyze_sessions.py sessoes.csv --metric focus --boot 20000
```

O script imprime a tabela por participante, Δ médio, IC95%, `d_z`, p aproximado e um veredito. Depois, calcula o índice de cegamento de Bang por condição:

```text
Cegamento (indice de Bang):
  active  BI = +0.00  (n=2; 1 corretos, 1 errados, 0 nao sei)
  sham    BI = +0.50  (n=2; 1 corretos, 0 errados, 1 nao sei)
```

`BI = (corretos − errados) / respostas`; `0` é compatível com cegamento perfeito e `±1` é o extremo. Com n pequeno, trate como descritivo.

| IC95% de `d_z` | Leitura |
|---|---|
| inteiro acima de +0,2 | efeito positivo consistente |
| inteiro abaixo de −0,2 | efeito negativo consistente |
| inteiro dentro de ±0,2 | equivalência prática |
| cruza 0 e/ou ±0,2 | inconclusivo — **não** prova ausência |

### 10.3 Hash do worklet

```bash
npm run hash:worklet
```

O app calcula o mesmo SHA-256 em runtime, a partir dos bytes que o navegador carregou, e grava o valor em cada sessão nova (campo JSON `dspVersion`, coluna CSV de mesmo nome). Assim, um CSV exportado pode ser ligado ao DSP exato que produziu o áudio, mesmo que a versão do app não mude. Registros antigos ficam com o campo vazio.

---

<a id="contribuicao"></a>

## 🤝 11. Contribuição

> **Estado atual:** o repositório público é [`github.com/Churinti/neurosound`](https://github.com/Churinti/neurosound), com CI e deploy para GitHub Pages. Contribuições seguem o fluxo de branch + pull request descrito abaixo.

### Como contribuir

1. Crie uma branch descritiva:

   ```bash
   git checkout -b feat/minha-mudanca
   ```

2. Instale e rode a checagem:

   ```bash
   npm install
   npm run check
   npm test
   npm run build
   ```

3. Teste no navegador, incluindo o diagnóstico (16/16) e, se mexer em sessões/cego, o fluxo completo de sorteio, PIN e exportação.

4. Abra um pull request descrevendo **o que mudou, por que e como foi verificado**.

### Padrões

- **Commits:** não há padrão identificado. Sugestão: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`). <!-- inferido -->
- **Branches:** não há padrão identificado. Sugestão: `feat/…`, `fix/…`, `docs/…`. <!-- inferido -->
- **Formatação:** não há Prettier/ESLint configurado. O código segue 2 espaços, aspas simples e ponto e vírgula.

### Guardrails do projeto

Uma contribuição não entra se:

- fizer claim médico, clínico ou de “aumento de inteligência”;
- adicionar taVNS ou qualquer estimulação elétrica (fora de escopo — ver `docs/SCOPE.md`);
- introduzir paywall/trial falso sem backend de pagamento e licença;
- quebrar o worklet autocontido ou os 16 diagnósticos;
- enviar dados pessoais sem consentimento explícito e minimização.

---

<a id="licenca"></a>

## 📄 12. Licença

O código deste repositório é distribuído sob a **GNU Affero General Public License v3.0 ou posterior** (`AGPL-3.0-or-later`). O texto completo está em [`LICENSE`](LICENSE).

Copyright (C) 2026 NeuroSound contributors.

Isso significa:

- você pode usar, estudar, modificar e redistribuir o código;
- versões modificadas distribuídas continuam sob a AGPL;
- se uma versão modificada for oferecida como serviço de rede, os usuários devem poder obter o código-fonte correspondente (AGPL §13);
- não há garantia, e o projeto não se torna um produto médico por causa da licença.

O app continua gratuito e sem paywall. A AGPL impede que uma versão fechada seja vendida como se fosse este projeto. Ao publicar uma instância, mantenha um link visível para o repositório/código-fonte.

Dependências de terceiros mantêm suas próprias licenças:

| Dependência | Licença |
|---|---|
| Svelte | MIT |
| Vite | MIT |
| TypeScript | Apache-2.0 |
| `@sveltejs/vite-plugin-svelte` | MIT |
| `svelte-check` | MIT |
| Vitest | MIT |

> O arquivo `docs/tTIS-review.pdf` é material de referência de terceiros. Sua origem e licença não estão declaradas, então ele **não é versionado nem redistribuído** por este repositório e **não** é relicenciado pela AGPL do projeto. Ele permanece apenas no ambiente local até que os direitos sejam confirmados.

---

<a id="distribuicao"></a>

## 💳 13. Modelo de distribuição e apoio

**Não há trial, paywall, cobrança ou verificação de licença.** O app é totalmente funcional sem pagamento. Também não há anúncios.

### Por que não há trial/paywall

Um “trial que pede compra depois” só é honesto se existir:

- um backend de pagamento real;
- um servidor de licenças que valide a compra;
- uma entidade legal para emitir cobrança e suporte;
- um produto validado o suficiente para ser vendido.

Nada disso existe neste projeto. Um paywall apenas no cliente seria trivialmente contornável (basta limpar o `localStorage` ou editar o bundle), daria uma falsa sensação de produto comercial e contradiria a posição de **protótipo de pesquisa**. Preferimos dizer o que é: uma ferramenta aberta para estudo, sem cobrança.

### Por que não há anúncio

Banner e display foram descartados por três motivos:

- **Privacidade:** o app declara não usar cookies, fingerprinting ou rastreamento. Rede de anúncio exige banner de consentimento (LGPD), cookies de terceiros e reescrita da política.
- **Segurança:** script de anúncio roda com acesso ao DOM e ao `localStorage`, onde ficam sessões, notas e resultados de pesquisa.
- **Retorno:** no volume atual de acessos, display rende poucos reais por mês — menos que um único contrato institucional.

### Apoio voluntário

O projeto aceita apoio voluntário, sem contrapartida que afete a ciência:

- página estática em `public/apoie.html` (rota `/apoie.html`), aberta pelo link **Apoiar o projeto** no rodapé;
- **sem scripts de terceiros, sem cookies e sem analytics** na página;
- Pix com seletor de valor (R$ 5, R$ 10, R$ 20 ou livre) e BR Code gerado no navegador;
- **Buy Me a Coffee** ([`buymeacoffee.com/cervejahulc`](https://buymeacoffee.com/cervejahulc)) apenas como link, sem widget;
- contato institucional opcional;
- o apoio **não compra** influência sobre resultados, prioridade científica ou menção em publicação.

Como configurar a página e o que cada canal implica: [`docs/SUPPORT.md`](docs/SUPPORT.md).

### Caminhos reais

| Caminho | Status | O que exigiria |
|---|---|---|
| Apoio voluntário (Pix/Buy Me a Coffee) | Pix e BMC configurados; institucional a definir | Chave Pix e links em `public/apoie.html` |
| Apoio institucional | Sob consulta | Contrato, escopo, nota fiscal (MEI/CNPJ) |
| Assinatura no Google Play | Futuro | App no Play, Play Billing e backend de validação |
| Anúncio display | Descartado | Contradiz a privacidade e rende pouco |

Qualquer cobrança real é um projeto separado — não uma chave escondida na UI.

---

<a id="limitacoes"></a>

## ⚠️ 14. Limitações e roadmap

### Limitações atuais

| Limitação | Consequência |
|---|---|
| Não mede SPL | O nível real no tímpano é desconhecido; calibração é manual |
| Não mede neurofisiologia | Não é possível afirmar “entrainment” sem EEG/ASSR |
| `localStorage` não é seguro | Qualquer script da origem (ou devtools) lê os dados |
| PIN não é autenticação forte | Protege contra acidente, não contra adversário |
| Sham silencioso é detectável | Silêncio não é cego por natureza |
| Auto-relato é exploratório | Sensível a expectativa; não substitui tarefa |
| Amostra pequena | n < 20 é piloto; o protocolo estima n ≈ 88 para d_z = 0,3 |
| Sem backend | Sem sincronização, multiusuário ou backup automático |
| Sem PWA/background audio | No mobile, o áudio pode parar em segundo plano |
| Sem verificação de polaridade | O teste “esquerda/direita” confirma o roteamento, não a polaridade absoluta do fone |
| Cegamento não é garantido | O palpite é registrado e o índice de Bang é descritivo; sham ainda pode ser detectável |

### Roadmap plausível

- [ ] PWA instalável + sessão de áudio em background.
- [ ] Teste de limiar auditivo para estimar ganho do fone.
- [ ] Terceiro braço (silêncio) no sorteio cego.
- [ ] Relatório HTML da análise pareada.
- [x] Reforço v1.1: git, licença AGPL-3.0, CI, SHA-256 do worklet e testes a 44,1 kHz.
- [x] Camada de método v1.2: selo de evidência, guardrail de 30 Hz, check de fones,
      “ouviu o batimento?”, palpite de condição e índice de Bang.
- [x] Camada de engenharia v1.3: E2E com Playwright, fluxo guiado pós-sessão,
      recuperação de órfã, relatório local `.md`, Wake Lock e pacote de citação.

> Itens marcados foram implementados. O restante é intenção, não compromisso. O plano
> detalhado, com prioridades e critérios de conclusão, está em
> [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

<a id="documentacao"></a>

## 📚 15. Documentação

| Documento | Conteúdo |
|---|---|
| [`LICENSE`](LICENSE) | Texto completo da AGPL-3.0 |
| [`CHANGELOG.md`](CHANGELOG.md) | O que mudou em cada versão, incluindo o que **não** mudou |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Como contribuir, política de evidência e checklist de PR |
| [`SECURITY.md`](SECURITY.md) | Como reportar vulnerabilidades e o que está fora de escopo |
| [`CITATION.cff`](CITATION.cff) | Metadados de citação no formato Citation File Format |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Plano priorizado (P0–P3) e critérios de conclusão |
| [`docs/RELEASING.md`](docs/RELEASING.md) | Tag, GitHub Release e emissão de DOI no Zenodo |
| [`docs/HELP.md`](docs/HELP.md) | Guia de uso: controles, protocolos, modo participante, dados e análise |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Correções da v1 → v2, com cálculo e justificativa |
| [`docs/DISCOVERY.md`](docs/DISCOVERY.md) | Como descobrir se algo funciona; erros que matam a descoberta |
| [`docs/PRIVACY.md`](docs/PRIVACY.md) | Chaves do `localStorage`, payload, retenção, LGPD, controles |
| [`docs/REFERENCES.md`](docs/REFERENCES.md) | Leituras, desenho, achados e o que cada estudo sustenta (ou não) |
| [`docs/PREREGISTRATION.md`](docs/PREREGISTRATION.md) | Template de pré-registro e mapeamento CONSORT-piloto |
| [`docs/SCOPE.md`](docs/SCOPE.md) | Dentro/fora de escopo; por que taVNS está fora |
| [`docs/SUPPORT.md`](docs/SUPPORT.md) | Modelo de apoio, configuração de Pix/Buy Me a Coffee e o que o apoio não compra |
| [`docs/VALIDATION-PROTOCOL.md`](docs/VALIDATION-PROTOCOL.md) | Desenho do estudo, poder, tarefas, cegamento, análise |
| [`docs/ideia0.txt`](docs/ideia0.txt) | Conversa original que originou o projeto |
| [`docs/NeuroSound-SDD.txt`](docs/NeuroSound-SDD.txt) | SDD v1 (histórico) |
| `docs/tTIS-review.pdf` | Revisão de hardware do tTIS elétrico — referência local, não redistribuída |

---

<a id="ciencia"></a>

## 🔬 16. Aviso científico

O NeuroSound parte do **tTIS** (estimulação transcraniana por interferência temporal), onde duas correntes de kHz se cruzam fisicamente no tecido e geram um envelope de baixa frequência no alvo profundo.

No áudio, a física do batimento é parecida — mas **o local da interferência não é**. No modo **monaural**, o envelope de Δf existe fisicamente na cóclea. No modo **binaural**, cada ouvido recebe um tom contínuo e o batimento é gerado pela comparação de fase no tronco encefálico: não há envelope acústico no ar. O aTIS é, portanto, uma **analogia de engenharia**, não uma replicação do tTIS.

### O “feixe” é perceptual, não físico

A metáfora do feixe **não** é cimática (Figuras de Chladni). Padrões de onda estacionária exigem comprimento de onda compatível com a estrutura e condições de contorno rígidas. A 40 Hz, o comprimento de onda é de ~8,6 m no ar e ~38 m em tecido mole — muito maior que uma cabeça. O crânio é curvo, laminado e cheio de líquido, e a condução óssea excita a cóclea de forma difusa, não um ponto do córtex.

Focalização física por som exigiria ultrassom (tFUS/LIFU, ~250–650 kHz, λ de poucos milímetros) com arrays defasados, correção de aberração craniana e neuronavegação — outra técnica, com outra segurança e outra regulação. O NeuroSound **não faz isso**. O que ele controla é a **imagem espacial percebida** por ITD fracionário (±0,7 ms) e ILD suave (±4,5 dB), além do envelope temporal. O rótulo “direção percebida” na interface reflete essa distinção.

### Método antes de resultado

O app não vende “arrastamento”. Ele registra o que foi entregue e o que o participante
relatou:

- **selo de evidência por preset**, de “ASSR estabelecido” a “não estabelecido”;
- **guardrail de 30 Hz**: no modo binatural, Δf acima de ~30 Hz deixa de ser batimento;
- **confirmação de fones e teste L/R** antes de cada sessão;
- **“você ouviu o batimento?”** e **palpite de condição** no formulário de resultado;
- **índice de Bang** calculado pelo script de análise;
- **template de pré-registro** com hipótese, n, desfecho primário e plano de análise.

O que a literatura permite dizer com honestidade:

- frequências e envelopes podem modular **arousal, atenção e consolidação**;
- os efeitos são pequenos, de estado e individualmente variáveis;
- **não** existe base para “injetar lógica”, “aumentar o QI” ou “estimular seletivamente” uma estrutura profunda por fones;
- “estimulação acústica do vago” não tem base mecanística demonstrada — som não estimula seletivamente o ABVN.

O app foi construído para que você possa **testar** hipóteses, não para confirmá-las. Se o resultado não aparecer, o resultado é esse.

---

<a id="referencias"></a>

## 📚 17. Referências

Lista curada para as decisões do app; **não** é uma revisão sistemática. O selo de
evidência é uma leitura conservadora, não um veredito clínico.

- Oster, G. (1973). Auditory beats in the brain. *Scientific American*, 229(4), 94–102. [doi](https://doi.org/10.1038/scientificamerican1073-94)
- Schwarz, D. W., & Taylor, P. (2005). Human auditory steady state responses to binaural and monaural beats. *Clinical Neurophysiology*, 116(3), 658–668. [doi](https://doi.org/10.1016/j.clinph.2004.09.014)
- Garcia-Argibay, M., Santed, M. A., & Reales, J. M. (2019). Efficacy of binaural auditory beats in cognition, anxiety, and pain perception: a meta-analysis. *Psychological Research*, 83(2), 357–372. [doi](https://doi.org/10.1007/s00426-018-1066-8)
- Ingendoh, R. M., Posny, E. S., & Heine, A. (2023). Binaural beats to entrain the brain? A systematic review. *PLOS ONE*, 18(5), e0286023. [doi](https://doi.org/10.1371/journal.pone.0286023)
- Fatima, I., et al. (2026). Efficacy of theta binaural beat therapy on pain, cognition and anxiety in adults: a systematic review and meta-analysis of randomized controlled trials. *Explore*. [doi](https://doi.org/10.1016/j.explore.2026.103471)
- Ngo, H.-V. V., Martinetz, T., Born, J., & Mölle, M. (2013). Auditory closed-loop stimulation of the sleep slow oscillation enhances memory. *Neuron*, 78(3), 545–553. [doi](https://doi.org/10.1016/j.neuron.2013.03.006)
- Esfahani, M. J., et al. (2023). Closed-loop auditory stimulation of sleep slow oscillations: basic principles and best practices. *Neuroscience & Biobehavioral Reviews*, 153, 105379. [doi](https://doi.org/10.1016/j.neubiorev.2023.105379)
- Dudysová, D., et al. (2024). Closed-loop auditory stimulation of slow-wave sleep in chronic insomnia: a pilot study. *Journal of Sleep Research*, 33(5), e14179. [doi](https://doi.org/10.1111/jsr.14179)
- Perrault, A. A., et al. (2025). Closed-loop auditory stimulation (CLAS) does not improve sleep or declarative memory in chronic insomnia [Preprint]. *medRxiv*. [doi](https://doi.org/10.1101/2025.03.04.25321710)
- Hajós, M., et al. (2024). Safety, tolerability, and efficacy estimate of evoked gamma oscillation in mild to moderate Alzheimer's disease. *Frontiers in Neurology*, 15, 1343588. [doi](https://doi.org/10.3389/fneur.2024.1343588)
- Lisman, J. E., & Jensen, O. (2013). The theta-gamma neural code. *Neuron*, 77(6), 1002–1016. [doi](https://doi.org/10.1016/j.neuron.2013.03.007)
- Bang, H., Ni, L., & Davis, C. E. (2004). Assessment of blinding in clinical trials. *Controlled Clinical Trials*, 25(2), 143–156. [doi](https://doi.org/10.1016/j.cct.2003.10.016)
- Eldridge, S. M., et al. (2016). CONSORT 2010 statement: extension to randomised pilot and feasibility trials. *BMJ*, 355, i5239. [doi](https://doi.org/10.1136/bmj.i5239)
- Grossman, N., et al. (2017). Noninvasive deep brain stimulation via temporally interfering electric fields. *Cell*, 169(6), 1029–1041.e16. [doi](https://doi.org/10.1016/j.cell.2017.05.024)

A tabela completa, com desenho, achado e limite de cada estudo, está em
[`docs/REFERENCES.md`](docs/REFERENCES.md).

---

<p align="center">
  <sub>NeuroSound · aTIS v1.3 · protótipo de pesquisa · sem claims clínicos</sub>
  <br />
  <sub><a href="docs/SUPPORT.md">Apoiar o projeto</a></sub>
</p>

<!--
Arquivos analisados para este README:
- package.json, package-lock.json (metadados de versão), vite.config.ts, svelte.config.js, tsconfig.json, index.html, .env.example, .gitignore
- src/main.ts, src/App.svelte, src/app.css, src/vite-env.d.ts
- src/lib/protocols.ts, engine.ts, analysis.ts, selftest.ts, session.ts, worklet.ts, profile.ts
- src/lib/analysis.test.ts, session.test.ts, profile.test.ts
- src/components/HeadStage.svelte, Scope.svelte, Slider.svelte, Diagnostics.svelte, Sessions.svelte, Profile.svelte, ParticipantView.svelte, PinDialog.svelte
- public/atis-processor.js, public/ajuda.html, public/apoie.html, public/favicon.svg
- docs/assets/neurosound-logo.png, docs/assets/neurosound-screenshot.png, docs/assets/neurosound-field.gif
- scripts/analyze_sessions.py, scripts/worklet-hash.mjs
- .github/workflows/ci.yml, .github/workflows/deploy.yml, LICENSE
- docs/DECISIONS.md, docs/DISCOVERY.md, docs/HELP.md, docs/PRIVACY.md, docs/SCOPE.md, docs/SUPPORT.md, docs/VALIDATION-PROTOCOL.md
- README.md anterior

Informações que não foi possível extrair:
- Docker: não há Dockerfile nem docker-compose.yml.
- Banco de dados: não há schema, migrations, ORM ou conexão.
- Cobertura de testes: há suíte Vitest local (`npm test`), mas não há relatório de cobertura.
- Remote público: configurado após a análise inicial em https://github.com/Churinti/neurosound.
- Ambiente de produção real, domínio, host e telemetria em operação: não configurados no repositório.
- Licença/origem de docs/tTIS-review.pdf: não declarada; o PDF não é versionado, não é redistribuído e não é relicenciado pela AGPL do projeto.
-->
