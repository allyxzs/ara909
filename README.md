# ARA 909 · Raciocínio

![Demonstração do ARA 909: o giz escrevendo os passos da prova na lousa](assets/demo.gif)

<img src="assets/logo.svg" alt="Logo do ARA 909: lousa verde com o símbolo portanto (∴) a giz" width="96">

**Quem prova, não chuta.**

Uma lousa de demonstração para lógica proposicional que roda inteira
na sua máquina: você escreve a fórmula a giz, e ela devolve a
tabela-verdade, a classificação, o solver SAT com a trilha passo a
passo e o veredito de implicações — com contramodelo quando a
implicação é inválida.

> **Honestidade científica:** isto é lógica proposicional clássica
> determinística (parser + tabela-verdade + DPLL), **sem IA e sem
> LLM**. Nada é "previsto" nem gerado por modelo: cada resposta pode
> ser conferida à mão, linha a linha da tabela ou refazendo a trilha
> do solver. O limite também é o da lógica proposicional: sem
> quantificadores (∀/∃), sem predicados — variáveis são proposições
> que valem V ou F.

## O que faz

- **Parser de fórmulas** com negação, conjunção, disjunção,
  implicação, bicondicional, parênteses, variáveis (inclusive nomes
  como `Chuva`) e `true`/`false`. Aceita ASCII e símbolos:
  `!` `~` `¬`, `&` `∧`, `|` `∨`, `->` `→`, `<->` `↔`.
  Precedência: `<->` mais fraca, depois `->` (associa à direita),
  `|`, `&`, `!`.
- **Tabela-verdade** completa (até 12 variáveis = 4096 linhas) e
  **classificação**: tautologia, contradição ou contingente, com
  exemplos de atribuição verdadeira e falsa.
- **Solver SAT por DPLL**: converte para a forma normal conjuntiva
  (elimina `->`/`<->`, empurra negações, distribui `|` sobre `&`),
  propaga cláusulas unitárias, decide, retrocede em conflito — e
  registra **cada passo numa trilha verificável**. Se satisfazível,
  devolve um modelo conferido avaliando a fórmula original.
- **Implicação lógica** premissas ⊢ conclusão: válida se
  premissas ∧ ¬conclusão é insatisfazível; inválida vem com um
  **contramodelo** (premissas verdadeiras, conclusão falsa) e a
  contagem total de contramodelos.
- **Lousa web** em `127.0.0.1:9090`: moldura de madeira, lousa
  verde-escura com borrões de giz apagado, passos numerados e
  bandeja com giz e apagador. Sem CDN, sem fonte externa.

## Exemplos reais (valores conferidos da demo)

As fórmulas da demonstração vivem em
[`exemplo/formulas.txt`](exemplo/formulas.txt) e os números abaixo
são exatamente os que `./bin/ara909 demo` imprime:

| Fórmula | Resultado |
|---|---|
| `((P -> Q) & P) -> Q` (modus ponens) | **tautologia** — 4/4 linhas verdadeiras |
| `P -> Q` | **contingente** — 3/4 linhas verdadeiras |
| `P & !P` | **contradição** — 0/2 linhas verdadeiras |
| `(P \| Q) & (!P \| R) & (!Q \| !R) & (P \| !R)` | **SAT satisfazível** — modelo `P=V, Q=F, R=V`, trilha de 4 passos (1 decisão, 2 propagações unitárias, 0 conflitos) |
| `P -> Q ; P ⊢ Q` | **válida** — 0 contramodelos |
| `P -> Q ; Q ⊢ P` | **inválida** — contramodelo `P=F, Q=V` (1 no total; é a falácia de afirmar o consequente) |

A trilha do DPLL para a fórmula do SAT, como sai na lousa:

```text
1. [decisão] nenhuma cláusula unitária; tento P = V (ordem alfabética, V antes de F)
2. [unidade] cláusula unitária (R) força R = V
3. [unidade] cláusula unitária (¬Q) força Q = F
4. [solução] todas as cláusulas satisfeitas; … Modelo conferido avaliando a fórmula original
```

![Print da lousa do ARA 909 com os cinco passos da demonstração](assets/print.png)

![Gráfico em giz: linhas verdadeiras de cada fórmula da demo](assets/grafico.svg)

O `assets/grafico.svg` é gerado pelo próprio código
(`./bin/ara909 grafico`), de forma determinística byte a byte — o CI
confere com `diff`.

## Como rodar (CLI)

Pré-requisito: Node 22+ (o TypeScript roda com o *type stripping*
nativo; zero dependências, sem build).

```sh
./bin/ara909 demo                              # demonstração determinística
./bin/ara909 demo --json                       # a mesma demo em JSON
./bin/ara909 tabela "((P -> Q) & P) -> Q"      # tabela-verdade + classificação
./bin/ara909 classifica "P -> Q"               # tautologia/contradição/contingente
./bin/ara909 sat "(P | Q) & !P"                # DPLL com trilha (saída 0 = satisfazível, 1 = não)
./bin/ara909 implica "P->Q;P" "Q"              # premissas ⊢ conclusão (0 = válida, 1 = inválida)
./bin/ara909 implica "P->Q;Q" "P"              # inválida: mostra o contramodelo P=F, Q=V
./bin/ara909 grafico                           # imprime o SVG do gráfico
./bin/ara909 grafico arq.svg                   # grava o gráfico em arq.svg
./bin/ara909 serve                             # lousa web em http://127.0.0.1:9090/
./bin/ara909 --version
./bin/ara909 --help
```

`tabela`, `classifica`, `sat` e `implica` aceitam `--json` para
saída de máquina. No `implica`, as premissas são separadas por
ponto e vírgula: `"P->Q;P"`.

Saída de `./bin/ara909 tabela "P -> Q"`:

```text
Fórmula: P → Q

      P |       Q | fórmula
--------+---------+--------
      V |       V |       V
      V |       F |       F
      F |       V |       V
      F |       F |       V

Classificação: contingente — 3/4 linhas verdadeiras, 1 falsa(s).
```

## Interface web

```sh
./bin/ara909 serve            # http://127.0.0.1:9090/  (só localhost)
./bin/ara909 serve --porta 9090
```

A lousa abre já com o modus ponens analisado. Escreva uma fórmula e
peça **tabela + classificação** ou **resolver SAT (DPLL)**; ou
preencha premissas e conclusão e pergunte **premissas ⊢ conclusão?**
— a resposta é escrita à direita, em passos numerados, com a tabela
em grade de giz quando ela cabe (até 8 variáveis).

## API JSON

Todas as rotas são locais (`127.0.0.1:9090`), sem estado:

| Rota | Descrição |
|---|---|
| `GET /` | a lousa (HTML/CSS/JS inline) |
| `GET /api/health` | `{ ok, agente: "ara909-raciocinio", porta: 9090 }` |
| `GET /api/demo` | classificações, SAT e implicações da demo, com trilhas |
| `POST /api/analisar` | `{ "formula": "P -> Q" }` → classificação + tabela (se ≤ 8 variáveis) |
| `POST /api/sat` | `{ "formula": "(P \| Q) & !P" }` → satisfazível, modelo, cláusulas e trilha do DPLL |
| `POST /api/implica` | `{ "premissas": "P->Q;P", "conclusao": "Q" }` (premissas também aceitam lista) → válida, contramodelo, total de contramodelos e trilha |

Fórmula quebrada ou JSON inválido → `400` com `{ ok: false, erro }`;
rota desconhecida → `404`; método errado → `405`.

```sh
curl -s http://127.0.0.1:9090/api/health
curl -s -X POST http://127.0.0.1:9090/api/implica \
  -H 'content-type: application/json' \
  -d '{"premissas":"P->Q;Q","conclusao":"P"}'
```

## Testes

```sh
make test        # ou: node --test tests/*.test.ts
make check       # testes + gráfico byte a byte + demo
make demo
make grafico     # regenera assets/grafico.svg
make assets      # regenera print.png e demo.gif (requer Pillow)
```

Os testes cobrem o núcleo (parser/precedência, avaliação, tabela,
classificação, FNC, DPLL satisfazível/insatisfazível com retrocesso,
conferência cruzada DPLL × tabela-verdade numa bateria de fórmulas,
implicação válida e inválida com contramodelo), a demo com valores
exatos, a CLI pelo `bin/ara909` (incluindo códigos de saída) e o
servidor (lousa, health, demo, analisar/sat/implica, 400/404/405).

## Privacidade

Local e privado por construção: o servidor escuta só em
`127.0.0.1`, não há conta, nuvem, CDN, fonte externa nem qualquer
requisição de rede. Suas fórmulas nunca saem da máquina — e, sendo
lógica determinística, nem "pensamento" de modelo existe aqui: só
giz, tabela e prova.

## Estrutura

```text
bin/ara909            lançador executável (sh → node src/main.ts)
src/logica.ts         parser, avaliação, tabela, classificação, FNC, DPLL, implicação
src/demo.ts           demonstração determinística a partir de exemplo/formulas.txt
src/grafico.ts        assets/grafico.svg gerado pelo próprio código
src/pagina.ts         a lousa (HTML/CSS/JS inline)
src/servidor.ts       HTTP local em 127.0.0.1:9090
src/main.ts           CLI
exemplo/formulas.txt  fórmulas da demo
tests/                testes do núcleo, da demo/CLI e do servidor
tools/make_assets.py  gera assets/print.png e assets/demo.gif (Pillow)
assets/               logo.svg, print.png, demo.gif, grafico.svg
```

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
