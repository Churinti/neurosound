# Segurança

O NeuroSound é uma aplicação estática, sem backend, sem conta e sem banco de dados.
A superfície de ataque é o navegador e o conteúdo servido.

## Versões suportadas

| Versão | Suporte |
|---|---|
| 1.3.x | recebe correções |
| < 1.3 | atualize para a versão atual |

## Como reportar

**Não abra issue pública para vulnerabilidades.** Use o
[GitHub Security Advisory](https://github.com/Churinti/neurosound/security/advisories/new)
do repositório. Inclua:

- versão do app e `dspVersion` (visíveis no Perfil e no registro);
- navegador e sistema;
- passos para reproduzir;
- impacto esperado (ex.: leitura de `localStorage`, injeção de HTML, negação de
  serviço).

Não inclua dados de participantes reais. Se o relato envolver um CSV, use um arquivo
sintético.

## Escopo

Dentro do escopo:

- XSS/injeção no app ou nas páginas estáticas;
- exposição de dados do `localStorage` por falha do próprio app;
- bypass do PIN que não seja trivial (o PIN é proteção contra acidente, não
  autenticação forte — isso está documentado);
- quebra do limitador de saída ou do worklet que possa causar pico perigoso;
- dependência comprometida.

Fora do escopo:

- acesso local via devtools, extensão maliciosa ou sistema comprometido;
- engenharia social;
- ausência de CSP em headers (o GitHub Pages não permite headers; há `<meta>` CSP);
- “o sham é detectável” ou “o app não mede SPL” — são limitações declaradas, não
  vulnerabilidades.

## Divulgação

O objetivo é responder em até 7 dias e corrigir antes de qualquer divulgação pública.
Crédito é dado no CHANGELOG, se você quiser.
