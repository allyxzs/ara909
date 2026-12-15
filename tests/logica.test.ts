// logica.test.ts — parser, avaliação, tabela, classificação, DPLL e
// implicação, incluindo conferência cruzada DPLL × tabela-verdade.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analisarFormula,
  avaliar,
  classificar,
  formatar,
  paraFNC,
  formatarClausula,
  resolverSAT,
  tabelaVerdade,
  verificarImplicacao,
  ErroLogica,
} from "../src/logica.ts";

const f = analisarFormula;

test("parser aceita ASCII e símbolos, com precedência e associatividade", () => {
  assert.equal(formatar(f("!P & Q | R -> S <-> T")), "¬P ∧ Q ∨ R → S ↔ T");
  assert.equal(formatar(f("¬(P ∧ Q)")), "¬(P ∧ Q)");
  assert.equal(formatar(f("~P")), "¬P");
  assert.equal(formatar(f("P -> Q -> R")), "P → Q → R"); // associa à direita
  assert.equal(formatar(f("(P -> Q) -> R")), "(P → Q) → R");
  assert.equal(formatar(f("P & (Q | R)")), "P ∧ (Q ∨ R)");
  assert.equal(formatar(f("true -> false")), "⊤ → ⊥");
  assert.equal(formatar(f("Chuva -> Molhado")), "Chuva → Molhado");
  // ida e volta: formatar e reanalisar dá a mesma fórmula canônica
  for (const texto of ["((P -> Q) & P) -> Q", "!(P <-> Q) | R", "P & Q & R", "P <-> Q <-> R"]) {
    assert.equal(formatar(f(formatar(f(texto)))), formatar(f(texto)));
  }
});

test("parser recusa fórmula quebrada com mensagem clara", () => {
  for (const texto of ["", "P &", "(P", "P Q", "P $ Q", "-> P", "P ->"]) {
    assert.throws(() => f(texto), ErroLogica, texto);
  }
});

test("avaliação de cada conectivo", () => {
  assert.equal(avaliar(f("P -> Q"), { P: true, Q: false }), false);
  assert.equal(avaliar(f("P -> Q"), { P: false, Q: false }), true);
  assert.equal(avaliar(f("P <-> Q"), { P: true, Q: true }), true);
  assert.equal(avaliar(f("P <-> Q"), { P: true, Q: false }), false);
  assert.equal(avaliar(f("!P & Q"), { P: false, Q: true }), true);
  assert.throws(() => avaliar(f("P"), {}), /sem valor/);
});

test("tabela-verdade: ordem das linhas e contagem", () => {
  const { variaveis, linhas } = tabelaVerdade(f("P -> Q"));
  assert.deepEqual(variaveis, ["P", "Q"]);
  assert.deepEqual(
    linhas.map((l) => [l.atribuicao.P, l.atribuicao.Q, l.resultado]),
    [
      [true, true, true],
      [true, false, false],
      [false, true, true],
      [false, false, true],
    ],
  );
  assert.throws(() => tabelaVerdade(f("A&B&C&D&E&F&G&H&I&J&K&L&M")), /tabela-verdade/);
});

test("classificação: tautologia, contradição e contingente", () => {
  const modus = classificar(f("((P -> Q) & P) -> Q"));
  assert.equal(modus.classe, "tautologia");
  assert.equal(modus.verdadeiras, 4);
  assert.equal(modus.falsas, 0);
  const contra = classificar(f("P & !P"));
  assert.equal(contra.classe, "contradição");
  assert.equal(contra.verdadeiras, 0);
  const cont = classificar(f("P -> Q"));
  assert.equal(cont.classe, "contingente");
  assert.equal(cont.verdadeiras, 3);
  assert.deepEqual(cont.exemploFalso, { P: true, Q: false });
  assert.equal(classificar(f("P | !P")).classe, "tautologia");
  assert.equal(classificar(f("(P <-> Q) <-> (!P <-> !Q)")).classe, "tautologia");
});

test("FNC: elimina implicação e bicondicional, distribui a disjunção", () => {
  assert.deepEqual(paraFNC(f("P -> Q")).map(formatarClausula), ["(¬P ∨ Q)"]);
  assert.deepEqual(paraFNC(f("P <-> Q")).map(formatarClausula), ["(¬P ∨ Q)", "(P ∨ ¬Q)"]);
  assert.deepEqual(
    paraFNC(f("P | (Q & R)")).map(formatarClausula),
    ["(P ∨ Q)", "(P ∨ R)"],
  );
  assert.deepEqual(paraFNC(f("!(P & Q)")).map(formatarClausula), ["(¬P ∨ ¬Q)"]);
  assert.deepEqual(paraFNC(f("true")), []);
  assert.deepEqual(paraFNC(f("false")).map(formatarClausula), ["⊥ (cláusula vazia)"]);
});

test("DPLL satisfazível devolve modelo que confere por avaliação", () => {
  const formula = f("(P | Q) & (!P | R) & (!Q | !R) & (P | !R)");
  const sat = resolverSAT(formula);
  assert.equal(sat.satisfazivel, true);
  assert.deepEqual(sat.modelo, { P: true, Q: false, R: true });
  assert.equal(avaliar(formula, sat.modelo!), true);
  assert.equal(sat.passos.at(-1)?.tipo, "solução");
  assert.ok(sat.passos.every((p, i) => p.numero === i + 1));
});

test("DPLL insatisfazível com conflito e retrocesso na trilha", () => {
  const simples = resolverSAT(f("P & !P"));
  assert.equal(simples.satisfazivel, false);
  assert.equal(simples.modelo, null);
  assert.ok(simples.passos.some((p) => p.tipo === "conflito"));
  assert.equal(simples.passos.at(-1)?.tipo, "insatisfazível");

  // Exige decisão errada, conflito e retrocesso antes de concluir.
  const formula = f("(P | Q) & (!P | Q) & (P | !Q) & (!P | !Q)");
  const sat = resolverSAT(formula);
  assert.equal(sat.satisfazivel, false);
  assert.ok(sat.decisoes >= 2 && sat.conflitos >= 2);
  assert.ok(sat.passos.some((p) => p.tipo === "retrocesso"));
});

test("DPLL concorda com a tabela-verdade numa bateria de fórmulas", () => {
  const formulas = [
    "P", "!P", "P & Q", "P | Q", "P -> Q", "P <-> Q",
    "((P -> Q) & (Q -> R)) -> (P -> R)",
    "(P | Q) & (!P | R) & (!Q | !R)",
    "((P & Q) -> R) <-> (P -> (Q -> R))",
    "!(P & Q) <-> (!P | !Q)",
    "(P -> Q) & (P -> !Q) & P",
    "((A | B) & (C | D)) & (!A | !C) & (!B | !D)",
  ];
  for (const texto of formulas) {
    const formula = f(texto);
    const sat = resolverSAT(formula);
    const algumaVerdadeira = tabelaVerdade(formula).linhas.some((l) => l.resultado);
    assert.equal(sat.satisfazivel, algumaVerdadeira, texto);
    if (sat.satisfazivel) assert.equal(avaliar(formula, sat.modelo!), true, texto);
  }
});

test("implicação válida: modus ponens e silogismo hipotético", () => {
  const mp = verificarImplicacao([f("P -> Q"), f("P")], f("Q"));
  assert.equal(mp.valida, true);
  assert.equal(mp.contramodelo, null);
  assert.equal(mp.totalContramodelos, 0);
  const sh = verificarImplicacao([f("P -> Q"), f("Q -> R")], f("P -> R"));
  assert.equal(sh.valida, true);
});

test("implicação inválida devolve contramodelo que confere", () => {
  const r = verificarImplicacao([f("P -> Q"), f("Q")], f("P"));
  assert.equal(r.valida, false);
  assert.deepEqual(r.contramodelo, { P: false, Q: true });
  assert.equal(r.totalContramodelos, 1);
  assert.equal(avaliar(f("P -> Q"), r.contramodelo!), true);
  assert.equal(avaliar(f("P"), r.contramodelo!), false);
  assert.throws(() => verificarImplicacao([], f("P")), /ao menos uma premissa/);
});
