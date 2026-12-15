// servidor.ts — HTTP local do ARA 909, só em 127.0.0.1:9090.
// Sem estado: cada requisição analisa as fórmulas recebidas e devolve
// o resultado com a trilha. Nada sai desta máquina.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import {
  analisarFormula,
  classificar,
  formatar,
  resolverSAT,
  tabelaVerdade,
  verificarImplicacao,
  ErroLogica,
} from "./logica.ts";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";

export const PORTA_PADRAO = 9090;
const LIMITE_CORPO = 64 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

function erroJson(res: ServerResponse, status: number, mensagem: string): void {
  responderJson(res, status, { ok: false, erro: mensagem });
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroLogica("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  const texto = Buffer.concat(pedacos).toString("utf8").trim();
  if (!texto) return {};
  try {
    const dados = JSON.parse(texto) as unknown;
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw new ErroLogica("o corpo precisa ser um objeto JSON");
    }
    return dados as Record<string, unknown>;
  } catch (erro) {
    if (erro instanceof ErroLogica) throw erro;
    throw new ErroLogica("JSON inválido no corpo da requisição");
  }
}

function formulaDoCorpo(corpo: Record<string, unknown>, campo = "formula") {
  const valor = corpo[campo];
  if (typeof valor !== "string") throw new ErroLogica(`informe "${campo}" como texto`);
  return analisarFormula(valor);
}

function premissasDoCorpo(corpo: Record<string, unknown>) {
  const valor = corpo.premissas;
  const textos = Array.isArray(valor)
    ? valor.map((v) => {
        if (typeof v !== "string") throw new ErroLogica("cada premissa precisa ser texto");
        return v;
      })
    : typeof valor === "string"
      ? valor.split(";").map((p) => p.trim()).filter(Boolean)
      : null;
  if (!textos || textos.length === 0) {
    throw new ErroLogica('informe "premissas" como texto separado por ";" ou lista de textos');
  }
  return textos.map((t) => analisarFormula(t));
}

const ROTAS: Record<string, string[]> = {
  "/": ["GET"],
  "/api/health": ["GET"],
  "/api/saude": ["GET"],
  "/api/demo": ["GET"],
  "/api/analisar": ["POST"],
  "/api/sat": ["POST"],
  "/api/implica": ["POST"],
};

export function criarServidor(): Server {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      const caminho = url.pathname;
      const metodo = req.method ?? "GET";
      const metodos = ROTAS[caminho];
      if (!metodos) return erroJson(res, 404, `rota não encontrada: ${caminho}`);
      if (!metodos.includes(metodo)) {
        res.setHeader("allow", metodos.join(", "));
        return erroJson(res, 405, `método ${metodo} não permitido em ${caminho}`);
      }

      if (caminho === "/") {
        const html = paginaHtml();
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (caminho === "/api/health" || caminho === "/api/saude") {
        return responderJson(res, 200, { ok: true, agente: "ara909-raciocinio", porta: PORTA_PADRAO });
      }
      if (caminho === "/api/demo") {
        const demo = executarDemo();
        return responderJson(res, 200, {
          ok: true,
          classificacoes: demo.classificacoes,
          satFormula: demo.satFormula,
          sat: demo.sat,
          valida: demo.valida,
          invalida: demo.invalida,
        });
      }
      if (caminho === "/api/analisar") {
        const formula = formulaDoCorpo(await lerJson(req));
        const classificacao = classificar(formula);
        return responderJson(res, 200, {
          ok: true,
          formula: formatar(formula),
          classificacao,
          tabela: classificacao.variaveis.length <= 8 ? tabelaVerdade(formula) : null,
        });
      }
      if (caminho === "/api/sat") {
        const formula = formulaDoCorpo(await lerJson(req));
        return responderJson(res, 200, { ok: true, formula: formatar(formula), sat: resolverSAT(formula) });
      }
      if (caminho === "/api/implica") {
        const corpo = await lerJson(req);
        const resultado = verificarImplicacao(premissasDoCorpo(corpo), formulaDoCorpo(corpo, "conclusao"));
        return responderJson(res, 200, { ok: true, ...resultado });
      }
      return erroJson(res, 404, `rota não encontrada: ${caminho}`);
    } catch (erro) {
      if (erro instanceof ErroLogica) return erroJson(res, 400, erro.message);
      return erroJson(res, 400, erro instanceof Error ? erro.message : "erro inesperado");
    }
  });
}

export function servir(porta = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 909 · Raciocínio — lousa em http://127.0.0.1:${porta}/`);
    console.log("Lógica proposicional clássica local: sem IA, sem nuvem. Ctrl+C apaga a lousa.");
  });
  return servidor;
}
