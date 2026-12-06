# Política de privacidade e dados

> **Resumo:** o NeuroSound não tem conta, servidor nem banco de dados. Tudo fica
> no `localStorage` do seu navegador. A telemetria é **opt-in**, começa
> **desligada** e envia apenas contagens agregadas — nunca o perfil, o código do
> participante, o código da sessão ou os resultados.

Este documento descreve o que o app faz hoje, no código. Ele não é aconselhamento
jurídico e não substitui uma avaliação de conformidade (LGPD/GDPR) feita por
responsável qualificado.

---

## 1. Onde os dados ficam

Tudo é local. O app não abre conexão de rede por conta própria, exceto quando
você liga a telemetria **e** existe um endpoint configurado.

| Chave no `localStorage` | Conteúdo | Quando é gravada |
|---|---|---|
| `neurosound.sessions.v1` | registros completos de sessão | ao iniciar/encerrar/editar uma sessão |
| `neurosound.alloc.v1` | fila do sorteio cego balanceado | ao sortear uma condição |
| `neurosound.pin.v1` | hash SHA-256 do PIN de experimentador | ao definir o PIN |
| `neurosound.blind.v1` | preferência de modo cego (`0`/`1`) | ao alternar o modo |
| `neurosound.participant.v1` | último código de participante digitado | ao editar o campo |
| `neurosound.profile.v1` | perfil local (campos opcionais) | ao editar a aba Perfil |
| `neurosound.telemetry.v1` | consentimento de telemetria (`0`/`1`) | ao ligar/desligar a chave |
| `neurosound.stats.v1` | contadores de uso agregados | ao abrir o app, iniciar sessão ou rodar diagnóstico |
| `neurosound.telemetry.lastSent.v1` | data/hora do último envio | após um envio bem-sucedido |

> O PIN é armazenado como hash, mas o restante não é criptografado. Qualquer
> pessoa com acesso ao navegador (ou ao devtools) consegue ler os dados. Isso é
> adequado a um protótipo de pesquisa, não a dados sensíveis de terceiros.

Cada registro de sessão novo inclui o campo `dspVersion`, com o SHA-256 do worklet
que gerou o áudio. É um identificador do código, não da pessoa, e **não** entra no
payload de telemetria.

Desde a v1.2, o registro também guarda `headphones` (confirmação de fones),
`beatPerceived` (“ouviu o batimento?”) e `guess` (palpite de condição). São dados de
método, ficam no `localStorage` e no CSV/JSON exportado, e **não** entram na
telemetria.

Desde a v1.3, os relatórios `.md` são gerados **no navegador** e baixados como arquivo.
Nenhum relatório é enviado a servidor. A recuperação de sessão órfã apenas fecha o
registro local e adiciona a nota `[sessão interrompida]`; o descarte remove o registro
do `localStorage` depois de confirmação.

---

## 2. Perfil

Os campos da aba **Perfil** são opcionais:

- como quer ser chamado;
- faixa de idade;
- experiência com áudio/meditação;
- objetivo principal;
- fone usado;
- observações.

Eles existem para dar contexto ao uso local. **Eles nunca entram no payload de
telemetria.** Se você exportar o backup completo, eles vão no arquivo JSON — esse
arquivo é seu e fica sob seu controle.

---

## 3. Telemetria (opt-in)

A chave começa **desligada**. Consentimento pré-marcado não é consentimento, então
nada é enviado até você ligar a chave deliberadamente.

### 3.1 O que pode ser enviado

O payload tem o esquema `neurosound.telemetry.v1`:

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

### 3.2 O que nunca é enviado

- nome, faixa de idade, experiência, objetivo, fone ou observações do perfil;
- código do participante (`P01`, etc.);
- código da sessão (`NS-XXXX`);
- datas de início/fim de cada sessão;
- parâmetros exatos do DSP (portadora, Δf, CFC, ITD, ruído, volume);
- notas, auto-relato (foco/calma/alerta), acurácia ou tempo de reação;
- confirmação de fones (`headphones`), “ouviu o batimento?” (`beatPerceived`) ou
  palpite de condição (`guess`).

Não há cookies, fingerprinting, publicidade ou rastreamento entre sites.

### 3.3 Endpoint

O envio só acontece se `VITE_TELEMETRY_URL` estiver definido no momento do build.
Sem ele, o botão **Enviar agora** fica desativado e a aba Perfil oferece
**Exportar prévia JSON** como alternativa.

Quem opera o app é responsável pelo endpoint: o repositório não inclui servidor,
banco de dados ou coletor. Se você configurar um, ele recebe um `POST
application/json` com o corpo acima.

### 3.4 Retenção

- No navegador: os contadores ficam até você usar **Apagar estatísticas** ou
  **Apagar tudo**.
- No endpoint: a retenção depende de quem o opera. O app não define prazo; se você
  for o operador, documente e aplique um prazo.

---

## 4. Seus controles

Na aba **Perfil**:

- ligar/desligar a telemetria a qualquer momento;
- ver a prévia exata antes de enviar;
- exportar a prévia em JSON;
- apagar as estatísticas;
- exportar todos os dados (perfil + sessões) em JSON;
- apagar perfil, histórico e estatísticas.

No painel de sessões:

- exportar CSV/JSON;
- importar JSON;
- apagar o histórico;
- revelar condições apenas com o PIN.

---

## 5. Segurança e limitações

- O `localStorage` é legível por qualquer script da mesma origem. Uma extensão
  maliciosa ou um XSS comprometeria os dados.
- O PIN protege contra revelação/saída acidental; não é autenticação forte.
- Em dispositivo compartilhado, use o modo participante e limpe os dados ao final.
- O app não mede SPL nem valida o volume real no tímpano. A responsabilidade pelo
  volume seguro é do operador.
- O app não é dispositivo médico e não se destina a diagnóstico ou tratamento.

### 5.1 Página de apoio

`public/apoie.html` (rota `/apoie.html`) é uma página estática, separada do app:

- não carrega scripts de terceiros, cookies ou analytics;
- não faz requisições externas enquanto está aberta;
- o botão “Copiar código Pix” usa apenas a Clipboard API do navegador;
- o BR Code Pix (EMV + CRC16) é montado localmente, sem serviço de QR ou encurtador;
- ao clicar em um canal externo (Buy Me a Coffee, e-mail), você sai do app e passa a
  valer a política do provedor.

Nenhum dado do app é enviado para essa página.

---

## 6. Participantes e dados de pesquisa

Se você usar o app em um estudo:

- obtenha consentimento informado por escrito, com finalidade, procedimentos,
  riscos e direito de retirada;
- prefira códigos (P01, P02…) em vez de nomes;
- não registre dados de saúde identificáveis no campo de notas;
- defina quem acessa os arquivos exportados e por quanto tempo;
- verifique se o desenho e a base legal atendem à LGPD (ou norma local);
- para menores de 18 anos, obtenha consentimento do responsável.

O modo cego registra a condição verdadeira no navegador. O participante não deve
operar a tela nem acessar o devtools durante a coleta.

---

## 7. Contato e mudanças

Não há canal formal de contato configurado neste repositório. Se ele for
publicado, adicione aqui o contato do responsável e a data da última revisão.

Alterações nesta política devem acompanhar mudanças no código que afetem coleta,
armazenamento ou envio de dados.
