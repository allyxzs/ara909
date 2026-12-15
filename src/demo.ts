// demo.ts — demonstração determinística do ARA 909, lida de
// exemplo/formulas.txt: modus ponens como tautologia, uma fórmula
// contingente, uma contradição, um SAT satisfazível com a trilha do
// DPLL, uma implicação válida e uma inválida com contramodelo.
// Sem rede, sem relógio, sem aleatoriedade: mesmos números sempre.

import { readFileSync } from "node:fs";
import {
  analisarFormula,
  classificar,
  formatar,
  formatarAtribuicao,
  resolverSAT,
  verificarImplicacao,
} from "./logica.ts";
import type { Classificacao, ResultadoImplicacao, ResultadoSAT } from "./logica.ts";

export function lerExemplo(): Record<string, string> {
  const texto = readFileSync(new URL("../exemplo/formulas.txt", import.meta.url), "utf8");
  const mapa: Record<string, string> = {};
  for (const linha of texto.split("\n")) {
    const limpa = linha.trim();
    if (!limpa || limpa.startsWith("#")) continue;
    const i = limpa.indexOf(":");
    if (i > 0) mapa[limpa.slice(0, i).trim()] = limpa.slice(i + 1).trim();
  }
  return mapa;
}

export interface ItemClassificacao {
  chave: string;
  formula: string;
  classificacao: Classificacao;
}

export interface ResultadoDemo {
  classificacoes: ItemClassificacao[];
  satFormula: string;
  sat: ResultadoSAT;
  valida: ResultadoImplicacao;
  invalida: ResultadoImplicacao;
}

export function executarDemo(): ResultadoDemo {
  const exemplo = lerExemplo();
  const classificacoes = ["modus-ponens", "contingente", "contradicao"].map((chave) => {
    const formula = analisarFormula(exemplo[chave]);
    return { chave, formula: formatar(formula), classificacao: classificar(formula) };
  });
  const satFormulaAst = analisarFormula(exemplo["sat"]);
  const premissas = (chave: string) => exemplo[chave].split(";").map((p) => analisarFormula(p.trim()));
  return {
    classificacoes,
    satFormula: formatar(satFormulaAst),
    sat: resolverSAT(satFormulaAst),
    valida: verificarImplicacao(premissas("valida-premissas"), analisarFormula(exemplo["valida-conclusao"])),
    invalida: verificarImplicacao(premissas("invalida-premissas"), analisarFormula(exemplo["invalida-conclusao"])),
  };
}

export function relatorioDemo(demo: ResultadoDemo): string {
  const linhas: string[] = [
    "ARA 909 · Raciocínio — demonstração na lousa",
    "Quem prova, não chuta.",
    "",
    "Lógica proposicional clássica determinística — sem IA, sem LLM:",
    "cada número abaixo sai da tabela-verdade ou da trilha do DPLL.",
    "",
    "1) Classificação pela tabela-verdade (exemplo/formulas.txt):",
  ];
  for (const item of demo.classificacoes) {
    const c = item.classificacao;
    linhas.push(
      `   ${item.formula}`,
      `     ${c.classe} — ${c.verdadeiras}/${c.linhas} linhas verdadeiras, ${c.falsas} falsa(s) (variáveis: ${c.variaveis.join(", ")})`,
    );
  }
  linhas.push(
    "",
    `2) SAT por DPLL: ${demo.satFormula}`,
    `   Forma normal conjuntiva: ${demo.sat.clausulas.join(" ∧ ")}`,
    `   Satisfazível: ${demo.sat.satisfazivel ? "sim" : "não"} · modelo: ${formatarAtribuicao(demo.sat.modelo)}`,
    `   Trilha: ${demo.sat.passos.length} passos (${demo.sat.decisoes} decisão(ões), ${demo.sat.propagacoes} propagações unitárias, ${demo.sat.conflitos} conflitos)`,
  );
  for (const passo of demo.sat.passos) {
    linhas.push(`     ${passo.numero}. [${passo.tipo}] ${passo.motivo}`);
  }
  linhas.push(
    "",
    `3) Implicação válida: ${demo.valida.premissas.join(" ; ")} ⊢ ${demo.valida.conclusao}`,
    `   Válida: ${demo.valida.valida ? "sim" : "não"} — premissas ∧ ¬conclusão é insatisfazível (${demo.valida.totalContramodelos} contramodelos)`,
    "",
    `4) Implicação inválida: ${demo.invalida.premissas.join(" ; ")} ⊢ ${demo.invalida.conclusao}`,
    `   Válida: ${demo.invalida.valida ? "sim" : "não"} — contramodelo: ${formatarAtribuicao(demo.invalida.contramodelo)} (${demo.invalida.totalContramodelos} contramodelo(s) no total)`,
    "   Nesse contramodelo as premissas são verdadeiras e a conclusão é falsa: é a falácia de afirmar o consequente.",
    "",
    "Para escrever na sua lousa:",
    '  ./bin/ara909 tabela "(P -> Q) & P -> Q"',
    '  ./bin/ara909 sat "(P | Q) & !P"',
    '  ./bin/ara909 implica "P->Q;P" "Q"',
    "  ./bin/ara909 serve    # http://127.0.0.1:9090/",
  );
  return linhas.join("\n") + "\n";
}
