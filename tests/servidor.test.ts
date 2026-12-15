// servidor.test.ts — API JSON em 127.0.0.1, porta efêmera:
// lousa, health, demo, analisar, sat, implica e erros 400/404/405.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base: string;

async function chamar(caminho: string, metodo = "GET", corpo?: unknown) {
  const r = await fetch(`${base}${caminho}`, {
    method: metodo,
    headers: { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: r.status, dados: (await r.json().catch(() => ({}))) as Record<string, any> };
}

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("GET / serve a lousa de giz sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /lousa de demonstração/);
  assert.match(html, /bandeja/);
  assert.match(html, /sem IA, sem LLM/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)/);
});

test("health e demo com os valores exatos", async () => {
  const health = await chamar("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.dados.agente, "ara909-raciocinio");
  assert.equal(health.dados.porta, 9090);
  const demo = await chamar("/api/demo");
  assert.equal(demo.status, 200);
  assert.equal(demo.dados.classificacoes[0].classificacao.classe, "tautologia");
  assert.deepEqual(demo.dados.sat.modelo, { P: true, Q: false, R: true });
  assert.equal(demo.dados.valida.valida, true);
  assert.deepEqual(demo.dados.invalida.contramodelo, { P: false, Q: true });
});

test("POST /api/analisar devolve classificação e tabela", async () => {
  const r = await chamar("/api/analisar", "POST", { formula: "((P -> Q) & P) -> Q" });
  assert.equal(r.status, 200);
  assert.equal(r.dados.classificacao.classe, "tautologia");
  assert.equal(r.dados.classificacao.verdadeiras, 4);
  assert.equal(r.dados.tabela.linhas.length, 4);
  assert.ok(r.dados.tabela.linhas.every((l: any) => l.resultado === true));
});

test("POST /api/sat e /api/implica", async () => {
  const sat = await chamar("/api/sat", "POST", { formula: "(P | Q) & !P" });
  assert.equal(sat.status, 200);
  assert.equal(sat.dados.sat.satisfazivel, true);
  assert.deepEqual(sat.dados.sat.modelo, { P: false, Q: true });
  assert.ok(sat.dados.sat.passos.length >= 2);

  const valida = await chamar("/api/implica", "POST", { premissas: "P->Q;P", conclusao: "Q" });
  assert.equal(valida.status, 200);
  assert.equal(valida.dados.valida, true);

  const invalida = await chamar("/api/implica", "POST", {
    premissas: ["P -> Q", "Q"],
    conclusao: "P",
  });
  assert.equal(invalida.status, 200);
  assert.equal(invalida.dados.valida, false);
  assert.deepEqual(invalida.dados.contramodelo, { P: false, Q: true });
});

test("erros: fórmula quebrada 400, rota 404, método 405, JSON inválido 400", async () => {
  assert.equal((await chamar("/api/analisar", "POST", { formula: "P &" })).status, 400);
  assert.equal((await chamar("/api/analisar", "POST", {})).status, 400);
  assert.equal((await chamar("/api/implica", "POST", { premissas: "", conclusao: "P" })).status, 400);
  assert.equal((await chamar("/api/nada")).status, 404);
  assert.equal((await chamar("/api/health", "POST", {})).status, 405);
  assert.equal((await chamar("/api/sat")).status, 405);
  const r = await fetch(`${base}/api/sat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{quebrado",
  });
  assert.equal(r.status, 400);
});
