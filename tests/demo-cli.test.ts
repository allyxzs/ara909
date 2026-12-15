// demo-cli.test.ts — demo determinística (valores exatos), exemplo,
// gráfico e CLI real pelo bin/ara909.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { executarDemo, lerExemplo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = join(raiz, "bin", "ara909");

function rodar(...args: string[]) {
  return spawnSync(bin, args, { encoding: "utf8", cwd: raiz });
}

test("exemplo/formulas.txt tem as chaves da demo", () => {
  const exemplo = lerExemplo();
  assert.deepEqual(Object.keys(exemplo).sort(), [
    "contingente", "contradicao", "invalida-conclusao", "invalida-premissas",
    "modus-ponens", "sat", "valida-conclusao", "valida-premissas",
  ]);
});

test("demo: valores exatos conferidos", () => {
  const demo = executarDemo();
  const [modus, contingente, contradicao] = demo.classificacoes;
  assert.equal(modus.formula, "(P → Q) ∧ P → Q");
  assert.equal(modus.classificacao.classe, "tautologia");
  assert.equal(modus.classificacao.verdadeiras, 4);
  assert.equal(contingente.classificacao.classe, "contingente");
  assert.equal(contingente.classificacao.verdadeiras, 3);
  assert.equal(contradicao.classificacao.classe, "contradição");
  assert.equal(contradicao.classificacao.verdadeiras, 0);
  assert.equal(demo.sat.satisfazivel, true);
  assert.deepEqual(demo.sat.modelo, { P: true, Q: false, R: true });
  assert.equal(demo.sat.passos.length, 4);
  assert.equal(demo.sat.decisoes, 1);
  assert.equal(demo.sat.propagacoes, 2);
  assert.equal(demo.sat.conflitos, 0);
  assert.equal(demo.valida.valida, true);
  assert.equal(demo.valida.totalContramodelos, 0);
  assert.equal(demo.invalida.valida, false);
  assert.deepEqual(demo.invalida.contramodelo, { P: false, Q: true });
  assert.equal(demo.invalida.totalContramodelos, 1);
  // determinística: duas execuções, mesmo relatório byte a byte
  assert.equal(relatorioDemo(executarDemo()), relatorioDemo(demo));
});

test("grafico é SVG determinístico com os números da demo", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.match(svg, /^<svg /);
  assert.match(svg, /ARA 909/);
  assert.match(svg, /4\/4/);
  assert.match(svg, /3\/4/);
  assert.match(svg, /0\/2/);
  assert.match(svg, /modelo P=V, Q=F, R=V/);
});

test("CLI: --version, --help e demo", () => {
  const versao = rodar("--version");
  assert.equal(versao.status, 0);
  assert.match(versao.stdout, /ara909-raciocinio 1\.0\.0/);
  const ajuda = rodar("--help");
  assert.equal(ajuda.status, 0);
  assert.match(ajuda.stdout, /implica "P->Q;P" "Q"/);
  assert.match(ajuda.stdout, /127\.0\.0\.1:9090/);
  const demo = rodar("demo");
  assert.equal(demo.status, 0);
  assert.match(demo.stdout, /tautologia — 4\/4/);
  assert.match(demo.stdout, /contramodelo: P=F, Q=V/);
});

test("CLI: tabela, classifica, sat e implica com códigos de saída", () => {
  const tabela = rodar("tabela", "P -> Q");
  assert.equal(tabela.status, 0);
  assert.match(tabela.stdout, /Classificação: contingente — 3\/4/);

  const classifica = rodar("classifica", "P & !P");
  assert.equal(classifica.status, 0);
  assert.match(classifica.stdout, /contradição/);

  const sat = rodar("sat", "(P | Q) & !P");
  assert.equal(sat.status, 0);
  assert.match(sat.stdout, /Satisfazível: sim/);
  assert.match(sat.stdout, /Modelo: P=F, Q=V/);

  const unsat = rodar("sat", "P & !P");
  assert.equal(unsat.status, 1);
  assert.match(unsat.stdout, /Satisfazível: não/);

  const valida = rodar("implica", "P->Q;P", "Q");
  assert.equal(valida.status, 0);
  assert.match(valida.stdout, /Válida ∴/);

  const invalida = rodar("implica", "P->Q;Q", "P");
  assert.equal(invalida.status, 1);
  assert.match(invalida.stdout, /contramodelo: P=F, Q=V/);

  const json = rodar("sat", "P | Q", "--json");
  assert.equal(json.status, 0);
  assert.equal(JSON.parse(json.stdout).sat.satisfazivel, true);

  const quebrada = rodar("tabela", "P &");
  assert.equal(quebrada.status, 1);
  assert.match(quebrada.stderr, /Erro:/);

  assert.equal(rodar("comando-que-nao-existe").status, 2);
});
