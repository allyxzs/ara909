// main.ts — CLI do ARA 909 Raciocínio.
//
//   bin/ara909 demo [--json]                 demonstração determinística
//   bin/ara909 tabela "<fórmula>" [--json]   tabela-verdade + classificação
//   bin/ara909 classifica "<fórmula>"        tautologia/contradição/contingente
//   bin/ara909 sat "<fórmula>" [--json]      DPLL com trilha (saída 0=sat, 1=unsat)
//   bin/ara909 implica "P->Q;P" "Q" [--json] premissas ⊢ conclusão (0=válida, 1=inválida)
//   bin/ara909 grafico [arquivo]             SVG determinístico
//   bin/ara909 serve [--porta 9090]          lousa web em 127.0.0.1
//
// Conectivos: ! ~/¬ (não), &/∧ (e), |/∨ (ou), ->/→ (implica),
// <->/↔ (equivale), parênteses, variáveis e true/false.
// Lógica proposicional clássica determinística — sem IA/LLM.

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  analisarFormula,
  classificar,
  formatar,
  formatarAtribuicao,
  resolverSAT,
  tabelaVerdade,
  verificarImplicacao,
  ErroLogica,
} from "./logica.ts";
import type { ResultadoSAT } from "./logica.ts";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 909 · Raciocínio ${VERSAO}
Quem prova, não chuta.

Lógica proposicional clássica determinística (TypeScript no Node 22+,
zero dependências), local e privada: parser, tabela-verdade,
classificação, solver SAT por DPLL com trilha verificável e
implicação lógica com contramodelo. Sem IA, sem LLM, sem nuvem —
cada resposta pode ser conferida à mão na lousa.

Uso:
  ./bin/ara909 demo                       demonstração (exemplo/formulas.txt)
  ./bin/ara909 demo --json                a mesma demo em JSON
  ./bin/ara909 tabela "((P -> Q) & P) -> Q"
  ./bin/ara909 classifica "P -> Q"        tautologia, contradição ou contingente
  ./bin/ara909 sat "(P | Q) & !P"         satisfazível? (saída 0 = sim, 1 = não)
  ./bin/ara909 implica "P->Q;P" "Q"       premissas ⊢ conclusão (0 = válida, 1 = inválida)
  ./bin/ara909 grafico                    imprime assets/grafico.svg
  ./bin/ara909 grafico arq.svg            grava o gráfico em arq.svg
  ./bin/ara909 serve                      lousa web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara909 serve --porta 9090
  ./bin/ara909 help                       esta ajuda

Sintaxe das fórmulas:
  !P  ~P  ¬P        negação          P & Q   P ∧ Q    conjunção (e)
  P | Q  P ∨ Q      disjunção (ou)   P -> Q  P → Q    implicação
  P <-> Q  P ↔ Q    bicondicional    true / false / ⊤ / ⊥
  Precedência: <-> mais fraca, depois -> (associa à direita), |, &, !.
  Premissas do "implica" são separadas por ponto e vírgula: "P->Q;P".
  Acrescente --json a tabela/sat/implica para saída de máquina.
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function imprimirPassos(sat: ResultadoSAT): void {
  for (const passo of sat.passos) {
    console.log(`  ${passo.numero}. [${passo.tipo}] ${passo.motivo}`);
  }
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  const json = args.includes("--json");
  const posicionais = args.filter((a) => a !== "--json");
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "versao":
        console.log(`ara909-raciocinio ${VERSAO}`);
        return 0;
      case "demo": {
        const demo = executarDemo();
        if (json) console.log(JSON.stringify(demo, null, 2));
        else process.stdout.write(relatorioDemo(demo));
        const ok =
          demo.classificacoes[0].classificacao.classe === "tautologia" &&
          demo.sat.satisfazivel &&
          demo.valida.valida &&
          !demo.invalida.valida &&
          demo.invalida.contramodelo !== null;
        return ok ? 0 : 1;
      }
      case "tabela": {
        const texto = posicionais[0];
        if (!texto) throw new ErroLogica('uso: tabela "<fórmula>"');
        const formula = analisarFormula(texto);
        const tabela = tabelaVerdade(formula);
        const classificacao = classificar(formula);
        if (json) {
          console.log(JSON.stringify({ formula: formatar(formula), classificacao, tabela }, null, 2));
          return 0;
        }
        console.log(`Fórmula: ${formatar(formula)}`);
        console.log("");
        const cabecalho = [...tabela.variaveis, "fórmula"];
        console.log(cabecalho.map((c) => c.padStart(Math.max(c.length, 7))).join(" | "));
        console.log(cabecalho.map((c) => "-".repeat(Math.max(c.length, 7))).join("-+-"));
        for (const linha of tabela.linhas) {
          const celulas = tabela.variaveis.map((v) => (linha.atribuicao[v] ? "V" : "F"));
          celulas.push(linha.resultado ? "V" : "F");
          console.log(celulas.map((c, i) => c.padStart(Math.max(cabecalho[i].length, 7))).join(" | "));
        }
        console.log("");
        console.log(
          `Classificação: ${classificacao.classe} — ${classificacao.verdadeiras}/${classificacao.linhas} linhas verdadeiras, ${classificacao.falsas} falsa(s).`,
        );
        return 0;
      }
      case "classifica": {
        const texto = posicionais[0];
        if (!texto) throw new ErroLogica('uso: classifica "<fórmula>"');
        const formula = analisarFormula(texto);
        const c = classificar(formula);
        if (json) {
          console.log(JSON.stringify({ formula: formatar(formula), classificacao: c }, null, 2));
          return 0;
        }
        console.log(`${formatar(formula)}`);
        console.log(`  ${c.classe} — ${c.verdadeiras}/${c.linhas} linhas verdadeiras, ${c.falsas} falsa(s)`);
        if (c.exemploVerdadeiro) console.log(`  exemplo verdadeiro: ${formatarAtribuicao(c.exemploVerdadeiro)}`);
        if (c.exemploFalso) console.log(`  exemplo falso: ${formatarAtribuicao(c.exemploFalso)}`);
        return 0;
      }
      case "sat": {
        const texto = posicionais[0];
        if (!texto) throw new ErroLogica('uso: sat "<fórmula>"');
        const formula = analisarFormula(texto);
        const sat = resolverSAT(formula);
        if (json) {
          console.log(JSON.stringify({ formula: formatar(formula), sat }, null, 2));
          return sat.satisfazivel ? 0 : 1;
        }
        console.log(`Fórmula: ${formatar(formula)}`);
        console.log(`Forma normal conjuntiva: ${sat.clausulas.join(" ∧ ") || "(sem cláusulas: sempre verdadeira)"}`);
        console.log(`Satisfazível: ${sat.satisfazivel ? "sim" : "não"}`);
        if (sat.modelo) console.log(`Modelo: ${formatarAtribuicao(sat.modelo)}`);
        console.log(`Trilha do DPLL (${sat.passos.length} passos, ${sat.decisoes} decisão(ões), ${sat.propagacoes} propagação(ões), ${sat.conflitos} conflito(s)):`);
        imprimirPassos(sat);
        return sat.satisfazivel ? 0 : 1;
      }
      case "implica": {
        const [premissasTexto, conclusaoTexto] = posicionais;
        if (!premissasTexto || !conclusaoTexto) {
          throw new ErroLogica('uso: implica "<premissa1>;<premissa2>" "<conclusão>"');
        }
        const premissas = premissasTexto.split(";").map((p) => analisarFormula(p.trim()));
        const resultado = verificarImplicacao(premissas, analisarFormula(conclusaoTexto));
        if (json) {
          console.log(JSON.stringify(resultado, null, 2));
          return resultado.valida ? 0 : 1;
        }
        console.log(`${resultado.premissas.join(" ; ")} ⊢ ${resultado.conclusao}`);
        if (resultado.valida) {
          console.log("Válida ∴ — premissas ∧ ¬conclusão é insatisfazível (0 contramodelos).");
        } else {
          console.log(`Inválida — contramodelo: ${formatarAtribuicao(resultado.contramodelo)} (${resultado.totalContramodelos} contramodelo(s) no total).`);
          console.log("Nesse contramodelo as premissas são verdadeiras e a conclusão é falsa.");
        }
        console.log("Trilha do DPLL sobre premissas ∧ ¬conclusão:");
        imprimirPassos(resultado.sat);
        return resultado.valida ? 0 : 1;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = posicionais.find((a) => !a.startsWith("--"));
        if (destino) {
          writeFileSync(destino, svg);
          console.log(`Gráfico gravado em ${destino}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "serve": {
        const porta = Number(opcao(args, "--porta") ?? PORTA_PADRAO);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroLogica(`porta inválida: ${opcao(args, "--porta")}`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`Comando desconhecido: ${comando}\n`);
        console.error(AJUDA);
        return 2;
    }
  } catch (erro) {
    console.error(`Erro: ${erro instanceof Error ? erro.message : String(erro)}`);
    return 1;
  }
}

const executadoDireto =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (executadoDireto) {
  process.exitCode = executar(process.argv.slice(2));
}
