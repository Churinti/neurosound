# Release e DOI

Passo a passo para transformar um commit em versão citável. O código é AGPL; o
arquivamento no Zenodo não muda a licença.

---

## 1. Antes de marcar a tag

1. `npm run check`, `npm test`, `npm run test:e2e`, `npm run build` verdes.
2. Diagnóstico no navegador em **16/16**.
3. `CHANGELOG.md` com a versão e a data.
4. `CITATION.cff` com `version` e `date-released`.
5. `package.json` e `package-lock.json` na mesma versão:
   `npm version X.Y.Z --no-git-tag-version`.
6. Rodapés e pill do Perfil na mesma versão.
7. Se o worklet mudou, registre o novo SHA-256 no CHANGELOG.

---

## 2. Tag e GitHub Release

```bash
git add -A
git commit -m "release: vX.Y.Z"
git tag -a vX.Y.Z -m "NeuroSound vX.Y.Z"
git push origin main --tags
```

No GitHub, crie a Release a partir da tag. Anexe, se quiser, o CSV de exemplo e o
PDF do artigo/preprint — **não** anexe dados de participantes.

---

## 3. Zenodo (DOI)

O DOI é emitido pelo Zenodo, não pelo repositório.

1. Entre em <https://zenodo.org> com a conta GitHub.
2. **Settings → GitHub → Sync now** e ative o repositório `Churinti/neurosound`.
3. Publique a Release no GitHub. O Zenodo arquiva o tarball e emite um DOI de
   **versão** e um **conceito** (todas as versões).
4. Copie o DOI de versão para:
   - `CITATION.cff` (bloco `identifiers`, tipo `doi`);
   - `README.md` e `README.en.md` (badge e seção de citação);
   - `.zenodo.json` não precisa do DOI; ele descreve o depósito.
5. Crie um novo commit `docs: add Zenodo DOI` e uma nova release de patch, se
   necessário. O DOI de conceito continua válido para todas as versões.

### Metadados

O arquivo [`.zenodo.json`](../.zenodo.json) define título, criadores, licença e
palavras-chave. Se ele divergir do `CITATION.cff`, o Zenodo usa o `.zenodo.json` —
mantenha os dois iguais.

---

## 4. Depois do DOI

- [ ] Badge de DOI no README PT e EN.
- [ ] Link do DOI na página “Pesquisa & Open Source” da Singularis.
- [ ] Link do DOI no projeto do OSF, junto do pré-registro.
- [ ] Verificar que a release aponta para o commit correto.
- [ ] Arquivar o `dspVersion` da release no CHANGELOG.

---

## 5. O que não fazer

- Não marque tag em árvore suja.
- Não publique release sem os testes verdes.
- Não reescreva uma tag já publicada; o DOI e o hash deixariam de corresponder.
- Não anexe dados pessoais, TCLE assinado ou CSV com notas identificáveis.
