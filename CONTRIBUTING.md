# Como contribuir

Obrigado pelo interesse. O NeuroSound é um protótipo de pesquisa, não um produto
médico. Contribuições são bem-vindas desde que preservem três coisas: **a ausência de
claims clínicos**, **a reprodutibilidade do DSP** e **a honestidade do método**.

> Antes de abrir uma issue, leia [`docs/HELP.md`](docs/HELP.md),
> [`docs/SCOPE.md`](docs/SCOPE.md) e [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

## 1. O que é bem-vindo

- correções de bugs e de acessibilidade;
- testes (unitários, E2E, casos-limite);
- melhorias de documentação e de tradução;
- análise estatística reprodutível e crítica metodológica;
- relatos de uso em laboratório, inclusive quando algo não funciona.

## 2. O que não entra

- claim médico, clínico, de “cura” ou de “aumento de inteligência”;
- estimulação elétrica (tDCS/tACS/taVNS/tTIS), tFUS/LIFU ou CLAS com EEG;
- paywall, trial falso, anúncio ou telemetria obrigatória;
- quebra do worklet autocontido ou dos 16 diagnósticos;
- coleta de dados pessoais sem consentimento e minimização;
- mudança de DSP sem teste, justificativa e registro em `docs/DECISIONS.md`;
- alteração do protocolo de validação depois de ver os dados.

Se a contribuição muda o estímulo, o desenho ou o schema do CSV, abra uma issue
**antes** do PR. Mudanças de schema quebram análises em andamento.

---

## 3. Ambiente

Requisitos: Node 20.19+ ou 22.12+ e npm.

```bash
npm ci
npm run check
npm test
npm run build
```

Para os testes de navegador:

```bash
npx playwright install chromium
npm run test:e2e
```

O comando `test:e2e` faz o build e sobe o `vite preview` sozinho. Na primeira vez,
o download do Chromium pode demorar.

---

## 4. Antes de abrir o PR

- [ ] `npm run check` sem erros nem avisos.
- [ ] `npm test` verde.
- [ ] `npm run test:e2e` verde (ou justifique por que não se aplica).
- [ ] `npm run build` conclui.
- [ ] Testei o fluxo no navegador, incluindo o diagnóstico 16/16 quando mexi em áudio.
- [ ] Atualizei a documentação e o `CHANGELOG.md`.
- [ ] Não introduzi claim clínico nem dependência de terceiros desnecessária.
- [ ] Se mudei o worklet, registrei o novo `dspVersion` e a justificativa.

Commits seguem [Conventional Commits](https://www.conventionalcommits.org/):
`feat:`, `fix:`, `docs:`, `test:`, `chore:`. Branches: `feat/…`, `fix/…`, `docs/…`.

---

## 5. Política de evidência

Uma frase só entra na UI ou na documentação se puder ser defendida com um estudo
listado em [`docs/REFERENCES.md`](docs/REFERENCES.md) — e com a distinção entre:

1. o que foi medido (ex.: ASSR de 40 Hz);
2. o que foi observado em grupo (ex.: meta-análise com efeito médio);
3. o que o app pode afirmar (ex.: “não é tratamento”).

Quando a literatura não sustenta o desfecho, o texto deve dizer isso. “Base teórica”
não é evidência. “Não estabelecido” é uma resposta aceitável.

---

## 6. Dados e privacidade

- Nunca inclua dados de participantes reais em issues, PRs ou capturas de tela.
- Use códigos (`P01`) e remova notas identificáveis.
- O `localStorage` não é criptografado; trate o navegador como ambiente não confiável.
- Se a contribuição adicionar qualquer campo novo, atualize `docs/PRIVACY.md` e
  explique se ele entra ou não na telemetria (o default é **não**).

---

## 7. Licença da contribuição

Ao enviar um PR, você concorda em licenciar a contribuição sob a
**AGPL-3.0-or-later**, a mesma licença do projeto. Não há CLA. Você mantém o crédito
autoral; o projeto mantém o código aberto.

Dúvidas de segurança: siga [`SECURITY.md`](SECURITY.md), não abra issue pública.
