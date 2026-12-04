# Apoio ao projeto

> **Resumo:** o NeuroSound é gratuito, sem anúncios e sem paywall. O apoio é
> voluntário, não muda o acesso ao app e não compra influência sobre resultados.
> A página pública fica em `public/apoie.html` e é servida em `/apoie.html`.

Este documento é para quem opera o projeto: explica o modelo de apoio, como
configurar a página e o que pode ou não ser prometido em troca de dinheiro.

Guia completo de uso do app: [`HELP.md`](HELP.md).

---

## 1. Por que apoio e não anúncio

Anúncio display foi descartado por três motivos:

1. **Contradiz a política de privacidade.** O app declara não usar cookies,
   fingerprinting ou rastreamento. AdSense e similares exigem banner de
   consentimento (LGPD), cookies de terceiros e reescrita da política.
2. **Risco de segurança.** Script de anúncio roda com acesso ao DOM e ao
   `localStorage`, onde ficam sessões e resultados de pesquisa.
3. **Retorno irrelevante.** Com o volume atual de acessos, o RPM de display
   rende poucos reais por mês — menos que um único contrato institucional.

O apoio voluntário preserva a promessa e tem custo de manutenção quase zero.

---

## 2. Canais

| Canal | Como funciona | Observação |
|---|---|---|
| **Pix** | Transferência direta; a página gera um BR Code com o valor escolhido | Sem intermediário; ideal para o Brasil |
| **Buy Me a Coffee** | Contribuição única ou mensal pelo site do BMC | Só como link; sem widget JS embutido; o valor é escolhido lá |
| **Apoio institucional** | Contrato de suporte, adaptação de protocolo e nota fiscal | Requer CNPJ/MEI e proposta por escrito |

A página mostra apenas os canais configurados. Se nenhum estiver preenchido, ela
exibe um aviso de "canais em configuração" — sem quebrar o layout.

---

## 3. Configurar a página

Toda a configuração fica no bloco `APOIO` de `public/apoie.html`:

```js
const APOIO = {
  pixKey: '319c34c1-f659-443c-ad41-753acc89dafb', // chave Pix aleatória (EVP, formato UUID)
  pixName: 'Paul Gonçalves',   // titular da conta; o app do banco mostra o nome do DICT
  pixCity: 'RIO DE JANEIRO',   // campo 60 do BR Code; cidade do recebedor
  email: '',                   // apoio institucional (opcional)
  bmcUrl: 'https://buymeacoffee.com/cervejahulc',
  bmcLabel: 'Buy Me a Coffee',
  amountPresets: [5, 10, 20]   // valores sugeridos, em reais
};
```

| Campo | Obrigatório | O que faz |
|---|---|---|
| `pixKey` | Para o cartão Pix | Chave que recebe a transferência. |
| `pixName` | Recomendado | Nome do recebedor exibido e embutido no BR Code (máx. 25, ASCII). |
| `pixCity` | Para o BR Code | Cidade do recebedor (máx. 15, ASCII), ex.: `RIO DE JANEIRO`. |
| `email` | Não | Mostra o cartão de apoio institucional com `mailto:`. |
| `bmcUrl` | Não | Mostra o cartão do Buy Me a Coffee. |
| `bmcLabel` | Não | Texto do botão do BMC. |
| `amountPresets` | Não | Botões de valor em reais. `[]` deixa só "Outro". |

### 3.1 Confira a chave Pix antes de publicar

O gerador usa a chave **exatamente como está escrita**. Formatos aceitos pelo Pix:

| Tipo | Formato | Exemplo |
|---|---|---|
| E-mail | endereço completo | `apoio@exemplo.com` |
| Telefone | E.164, com `+55` | `+5547987654321` |
| CPF/CNPJ | só dígitos | `12345678901` |
| Aleatória | UUID | `123e4567-e89b-12d3-a456-426614174000` |

Se a sua chave aparece só com dígitos e deveria ser telefone, confira no app do banco:
uma chave de telefone registrada no DICT fica em E.164 (`+55…`). Chave errada faz o
BR Code abrir com “recebedor não encontrado” — e uma página de apoio com Pix quebrado
custa mais confiança do que uma página sem Pix.

**Privacidade da chave.** CPF/CNPJ como chave Pix aparece em todo BR Code gerado e
pode ser lido por qualquer pessoa que receba o código. Funciona, mas expõe um dado
pessoal que costuma ser usado em cobrança e phishing. A recomendação é usar uma
**chave aleatória (EVP)**, gerada no app do banco: ela tem formato UUID, não revela
nome, CPF, telefone ou e-mail e pode ser revogada/rotacionada sem trocar de conta.
Telefone e e-mail também funcionam, mas ficam públicos do mesmo jeito.

O `pixName` deve ser o nome do titular exibido pelo banco para aquela chave. Se o
nome não bater, o pagamento ainda pode ser concluído, mas o recebedor aparece
diferente do esperado — o que parece golpe para quem está apoiando.

**O nome vem do DICT, não do campo 59.** Quando o pagador cola o código, o app do
banco consulta o DICT pela chave e mostra o **titular da conta**, não o texto que
está no BR Code. O campo 59 é apenas um rótulo e a maioria dos apps ignora. Por
isso, se a chave estiver em conta de pessoa física, o pagador vê o nome da pessoa
mesmo que o projeto tenha marca própria. Nesse caso, use o nome do titular no
`pixName` e diga na página que o valor cai na conta pessoal do responsável — em
vez de anunciar o nome da marca, que não existe como recebedor naquele Pix.

### 3.2 Seletor de valor e BR Code

O cartão Pix monta os botões `R$ 5`, `R$ 10`, `R$ 20` e **Outro** (valor livre). Ao
escolher um valor, a página gera um **BR Code estático** (Pix Copia e Cola) com:

- campo `26` (merchant account info) com `br.gov.bcb.pix` e a chave;
- campo `54` com o valor em reais (`10.00`);
- campos `58`/`59`/`60` com país, nome e cidade;
- `txid` fixo `***`;
- CRC16/CCITT-FALSE no campo `63`.

O código é gerado **no navegador**, sem biblioteca, sem QR de terceiro e sem
requisição externa. Sem valor selecionado, o campo `54` é omitido e o pagador digita
o valor no app do banco.

Se `pixCity` estiver vazio, a página não gera o BR Code (o campo 60 é obrigatório no
padrão) e cai para o modo “copiar a chave + informe o valor”. É um fallback, não o
estado recomendado.

> O QR Code não é desenhado pela página: não há gerador de QR embutido e um serviço
> externo quebraria a promessa de “sem requisições externas”. O código Copia e Cola
> funciona em qualquer app de banco.

### 3.3 Publicar e testar

1. Rode `npm run dev` e abra `http://localhost:5173/apoie.html`.
2. Clique em cada valor e em **Outro**; confira se o código muda e se a nota mostra o
   valor.
3. Copie o código. Se o clipboard for negado, o texto fica selecionado para cópia
   manual.
4. **Teste com R$ 1 no seu próprio banco** antes de divulgar: cole em “Pix Copia e
   Cola”, confira recebedor e valor e só então publique.
5. Clique no cartão do Buy Me a Coffee e confirme que abre
   `https://buymeacoffee.com/cervejahulc`.
6. Abra o DevTools → Network e recarregue: a página não deve fazer requisições
   externas.
7. Teste em largura de celular (os botões quebram linha).
8. `npm run build` copia a página para `dist/apoie.html`.

> Em desenvolvimento, o Vite serve `public/` direto; em produção, é preciso rebuildar
> para publicar a alteração.

### 3.4 Manutenção

- Se um canal for encerrado, remova-o da página no mesmo commit.
- Se mudar a chave, refaça o teste de R$ 1.
- Se mudar `pixName`/`pixCity`, o BR Code muda (e o CRC também) — é esperado.
- Não coloque script de terceiro, pixel, fonte remota ou analytics nesta página.

---

## 4. O que o apoio financia

- domínio e hospedagem do app e da documentação;
- tempo de manutenção, testes e correções;
- validação do protocolo e análise de dados de piloto;
- acessibilidade e tradução da documentação.

Transparência ajuda: se possível, publique um resumo anual do que foi pago com
o apoio. Não é obrigatório, mas combina com o resto do projeto.

---

## 5. O que o apoio **não** compra

Deixar isso explícito protege a integridade do projeto:

- influência sobre resultados ou conclusões;
- prioridade científica ou menção em publicação;
- exclusividade de uso ou acesso antecipado a dados;
- alteração de protocolo para produzir o resultado desejado;
- qualquer claim clínico ou médico.

Se um estudo não mostrar efeito, o resultado é esse — independentemente de quem
apoiou.

---

## 6. Privacidade da página

`public/apoie.html` é estática e autocontida:

- sem scripts de terceiros, sem cookies, sem analytics;
- sem requisições externas enquanto a página está aberta;
- o botão “Copiar código Pix” usa a Clipboard API do navegador, localmente;
- o BR Code é montado no navegador (EMV + CRC16), sem serviço de QR ou encurtador;
- ao clicar em um canal externo (Buy Me a Coffee, e-mail), você sai do app e passa a
  valer a política do provedor.

O app em si continua sem conexões de rede, exceto a telemetria opt-in descrita em
[`PRIVACY.md`](PRIVACY.md).

---

## 7. Apoio institucional

Para laboratórios, universidades e clínicas de pesquisa, o caminho realista é um
contrato pequeno de apoio, com escopo fechado. Exemplo de escopo:

| Item | Inclui |
|---|---|
| Suporte | instalação, configuração e dúvidas por e-mail |
| Protocolo | adaptação do desenho experimental e do sorteio cego |
| Análise | execução e interpretação do script pareado |
| Treinamento | sessão online de 1–2 h com a equipe |
| Documento | nota fiscal pelo MEI/CNPJ e termo de uso |

O que **não** inclui: exclusividade, influência em resultados, promessa de efeito
ou qualquer alegação clínica. O contrato deve dizer isso por escrito.

---

## 8. Contabilidade e limites

- Guarde comprovantes de doações e recibos de contratos.
- Doação voluntária e receita de serviço podem ter tratamentos fiscais
  diferentes; consulte um contador.
- Este documento não é orientação jurídica, contábil ou fiscal.

---

## 9. Manutenção deste documento

Atualize este arquivo e `public/apoie.html` juntos. Se um canal for encerrado,
remova-o da página no mesmo commit — link quebrado em página de apoio custa
confiança.
