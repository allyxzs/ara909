# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 909 Raciocínio: lógica proposicional clássica
  local e privada, em TypeScript (Node 22+, só stdlib, zero
  dependências). Sem IA/LLM: tudo é determinístico e verificável.
- Núcleo: parser (negação, conjunção, disjunção, implicação,
  bicondicional, parênteses, variáveis, `true`/`false`; ASCII e
  símbolos ¬ ∧ ∨ → ↔), avaliação, tabela-verdade, classificação
  (tautologia/contradição/contingente), solver SAT por DPLL com
  trilha de passos verificável e implicação lógica
  premissas ⊢ conclusão com contramodelo quando inválida.
- Interface-objeto: lousa de demonstração com moldura de madeira,
  lousa verde-escura, passos numerados a giz e bandeja com giz e
  apagador. Servidor só em `127.0.0.1:9090`.
- CLI com `demo` determinística (lê `exemplo/formulas.txt`),
  `tabela`, `classifica`, `sat`, `implica`, `grafico`, `serve`,
  `--version` e `--help`.
- API JSON: `GET /api/health`, `GET /api/demo`,
  `POST /api/analisar`, `POST /api/sat`, `POST /api/implica`.
