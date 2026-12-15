// logica.ts — núcleo do ARA 909 Raciocínio.
//
// Lógica proposicional clássica, determinística, só stdlib: parser,
// avaliação, tabela-verdade, classificação, solver SAT por DPLL com
// trilha de passos verificável e implicação lógica com contramodelo.
// Não há IA/LLM aqui: cada resposta pode ser conferida linha a linha
// da tabela-verdade ou refazendo a trilha do DPLL.

export type Formula =
  | { tipo: "var"; nome: string }
  | { tipo: "const"; valor: boolean }
  | { tipo: "nao"; filho: Formula }
  | { tipo: "e" | "ou" | "implica" | "equivale"; esq: Formula; dir: Formula };

export class ErroLogica extends Error {}

export const MAX_VARIAVEIS_TABELA = 12;
export const MAX_VARIAVEIS = 24;

// ---------- Parser ----------
// Precedência (da mais fraca à mais forte): <-> , -> (associa à direita),
// | , & , ! , átomo. Aceita ASCII e símbolos: ! ~/¬, &/∧, |/∨, ->/→,
// <->/↔, true/false (e ⊤/⊥).

interface Token { tipo: string; texto: string; pos: number }

function tokenizar(entrada: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < entrada.length) {
    const c = entrada[i];
    if (/\s/.test(c)) { i++; continue; }
    if (entrada.startsWith("<->", i)) { tokens.push({ tipo: "equivale", texto: "<->", pos: i }); i += 3; continue; }
    if (entrada.startsWith("->", i)) { tokens.push({ tipo: "implica", texto: "->", pos: i }); i += 2; continue; }
    const simples: Record<string, string> = {
      "(": "abre", ")": "fecha",
      "!": "nao", "~": "nao", "¬": "nao",
      "&": "e", "∧": "e",
      "|": "ou", "∨": "ou",
      "→": "implica", "↔": "equivale",
      "⊤": "verdadeiro", "⊥": "falso",
    };
    if (simples[c]) { tokens.push({ tipo: simples[c], texto: c, pos: i }); i++; continue; }
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(entrada.slice(i));
    if (m) {
      const palavra = m[0];
      if (palavra === "true") tokens.push({ tipo: "verdadeiro", texto: palavra, pos: i });
      else if (palavra === "false") tokens.push({ tipo: "falso", texto: palavra, pos: i });
      else tokens.push({ tipo: "var", texto: palavra, pos: i });
      i += palavra.length;
      continue;
    }
    throw new ErroLogica(`caractere inesperado "${c}" na posição ${i + 1}`);
  }
  tokens.push({ tipo: "fim", texto: "", pos: entrada.length });
  return tokens;
}

export function analisarFormula(entrada: string): Formula {
  if (typeof entrada !== "string" || entrada.trim() === "") {
    throw new ErroLogica("a fórmula está vazia");
  }
  if (entrada.length > 2000) throw new ErroLogica("fórmula longa demais (máximo de 2000 caracteres)");
  const tokens = tokenizar(entrada);
  let i = 0;
  const atual = () => tokens[i];
  const consumir = (tipo: string): boolean => {
    if (atual().tipo === tipo) { i++; return true; }
    return false;
  };
  const esperar = (tipo: string, rotulo: string) => {
    if (!consumir(tipo)) {
      throw new ErroLogica(`esperava ${rotulo} na posição ${atual().pos + 1}, achei "${atual().texto || "fim"}"`);
    }
  };

  function equivalencia(): Formula {
    let esq = implicacao();
    while (consumir("equivale")) esq = { tipo: "equivale", esq, dir: implicacao() };
    return esq;
  }
  function implicacao(): Formula {
    const esq = disjuncao();
    if (consumir("implica")) return { tipo: "implica", esq, dir: implicacao() }; // direita
    return esq;
  }
  function disjuncao(): Formula {
    let esq = conjuncao();
    while (consumir("ou")) esq = { tipo: "ou", esq, dir: conjuncao() };
    return esq;
  }
  function conjuncao(): Formula {
    let esq = unaria();
    while (consumir("e")) esq = { tipo: "e", esq, dir: unaria() };
    return esq;
  }
  function unaria(): Formula {
    if (consumir("nao")) return { tipo: "nao", filho: unaria() };
    return atomo();
  }
  function atomo(): Formula {
    const t = atual();
    if (consumir("abre")) {
      const dentro = equivalencia();
      esperar("fecha", '")"');
      return dentro;
    }
    if (consumir("var")) return { tipo: "var", nome: t.texto };
    if (consumir("verdadeiro")) return { tipo: "const", valor: true };
    if (consumir("falso")) return { tipo: "const", valor: false };
    throw new ErroLogica(`esperava variável, "true", "false" ou "(" na posição ${t.pos + 1}, achei "${t.texto || "fim"}"`);
  }

  const formula = equivalencia();
  if (atual().tipo !== "fim") {
    throw new ErroLogica(`sobrou "${atual().texto}" na posição ${atual().pos + 1} — faltou um conectivo?`);
  }
  const vars = variaveis(formula);
  if (vars.length > MAX_VARIAVEIS) {
    throw new ErroLogica(`variáveis demais: ${vars.length} (máximo de ${MAX_VARIAVEIS})`);
  }
  return formula;
}

/** Variáveis em ordem alfabética (determinística). */
export function variaveis(formula: Formula): string[] {
  const conjunto = new Set<string>();
  const andar = (f: Formula) => {
    if (f.tipo === "var") conjunto.add(f.nome);
    else if (f.tipo === "nao") andar(f.filho);
    else if (f.tipo !== "const") { andar(f.esq); andar(f.dir); }
  };
  andar(formula);
  return [...conjunto].sort();
}

const SIMBOLO: Record<string, string> = { e: "∧", ou: "∨", implica: "→", equivale: "↔" };
const PRECEDENCIA: Record<string, number> = { equivale: 1, implica: 2, ou: 3, e: 4 };

/** Impressão canônica com símbolos lógicos e parênteses mínimos. */
export function formatar(formula: Formula, pai = 0): string {
  switch (formula.tipo) {
    case "var": return formula.nome;
    case "const": return formula.valor ? "⊤" : "⊥";
    case "nao": {
      const dentro = formatar(formula.filho);
      return `¬${formula.filho.tipo === "var" || formula.filho.tipo === "const" || formula.filho.tipo === "nao" ? dentro : `(${dentro})`}`;
    }
    default: {
      const p = PRECEDENCIA[formula.tipo];
      const esq = formatar(formula.esq);
      const dir = formatar(formula.dir);
      const binario = (f: Formula) => f.tipo !== "var" && f.tipo !== "const" && f.tipo !== "nao";
      // -> associa à direita: o lado esquerdo de mesmo nível precisa de parênteses.
      const esqFinal = binario(formula.esq) && (PRECEDENCIA[formula.esq.tipo] < p || (formula.tipo === "implica" && PRECEDENCIA[formula.esq.tipo] === p)) ? `(${esq})` : esq;
      const dirFinal = binario(formula.dir) && PRECEDENCIA[formula.dir.tipo] < (formula.tipo === "implica" ? p : p + 1) ? `(${dir})` : dir;
      const texto = `${esqFinal} ${SIMBOLO[formula.tipo]} ${dirFinal}`;
      return p < pai ? `(${texto})` : texto;
    }
  }
}

export type Atribuicao = Record<string, boolean>;

export function avaliar(formula: Formula, atribuicao: Atribuicao): boolean {
  switch (formula.tipo) {
    case "var": {
      if (!(formula.nome in atribuicao)) throw new ErroLogica(`variável sem valor: ${formula.nome}`);
      return atribuicao[formula.nome];
    }
    case "const": return formula.valor;
    case "nao": return !avaliar(formula.filho, atribuicao);
    case "e": return avaliar(formula.esq, atribuicao) && avaliar(formula.dir, atribuicao);
    case "ou": return avaliar(formula.esq, atribuicao) || avaliar(formula.dir, atribuicao);
    case "implica": return !avaliar(formula.esq, atribuicao) || avaliar(formula.dir, atribuicao);
    case "equivale": return avaliar(formula.esq, atribuicao) === avaliar(formula.dir, atribuicao);
  }
}

// ---------- Tabela-verdade e classificação ----------

export interface LinhaTabela { atribuicao: Atribuicao; resultado: boolean }

export function tabelaVerdade(formula: Formula): { variaveis: string[]; linhas: LinhaTabela[] } {
  const vars = variaveis(formula);
  if (vars.length > MAX_VARIAVEIS_TABELA) {
    throw new ErroLogica(
      `tabela-verdade com ${vars.length} variáveis teria ${2 ** vars.length} linhas (máximo de ${MAX_VARIAVEIS_TABELA} variáveis) — use o solver SAT`,
    );
  }
  const linhas: LinhaTabela[] = [];
  const total = 2 ** vars.length;
  for (let n = 0; n < total; n++) {
    const atribuicao: Atribuicao = {};
    vars.forEach((v, idx) => {
      // Primeira linha tudo verdadeiro; a última variável alterna mais rápido.
      atribuicao[v] = ((total - 1 - n) >> (vars.length - 1 - idx)) % 2 === 1;
    });
    linhas.push({ atribuicao, resultado: avaliar(formula, atribuicao) });
  }
  return { variaveis: vars, linhas };
}

export type Classe = "tautologia" | "contradição" | "contingente";

export interface Classificacao {
  classe: Classe;
  variaveis: string[];
  linhas: number;
  verdadeiras: number;
  falsas: number;
  exemploVerdadeiro: Atribuicao | null;
  exemploFalso: Atribuicao | null;
}

export function classificar(formula: Formula): Classificacao {
  const { variaveis: vars, linhas } = tabelaVerdade(formula);
  const verdadeiras = linhas.filter((l) => l.resultado);
  const falsas = linhas.filter((l) => !l.resultado);
  return {
    classe: falsas.length === 0 ? "tautologia" : verdadeiras.length === 0 ? "contradição" : "contingente",
    variaveis: vars,
    linhas: linhas.length,
    verdadeiras: verdadeiras.length,
    falsas: falsas.length,
    exemploVerdadeiro: verdadeiras[0]?.atribuicao ?? null,
    exemploFalso: falsas[0]?.atribuicao ?? null,
  };
}

// ---------- Forma normal conjuntiva (para o DPLL) ----------

export interface Literal { variavel: string; negado: boolean }
export type Clausula = Literal[];

const lit = (variavel: string, negado = false): Literal => ({ variavel, negado });
export const formatarLiteral = (l: Literal): string => (l.negado ? `¬${l.variavel}` : l.variavel);
export const formatarClausula = (c: Clausula): string =>
  c.length === 0 ? "⊥ (cláusula vazia)" : `(${c.map(formatarLiteral).join(" ∨ ")})`;

/** Elimina →/↔ e empurra negações até os átomos (forma normal de negação). */
function fnn(formula: Formula, negado: boolean): Formula {
  switch (formula.tipo) {
    case "var": return negado ? { tipo: "nao", filho: formula } : formula;
    case "const": return { tipo: "const", valor: negado ? !formula.valor : formula.valor };
    case "nao": return fnn(formula.filho, !negado);
    case "e":
      return negado
        ? { tipo: "ou", esq: fnn(formula.esq, true), dir: fnn(formula.dir, true) }
        : { tipo: "e", esq: fnn(formula.esq, false), dir: fnn(formula.dir, false) };
    case "ou":
      return negado
        ? { tipo: "e", esq: fnn(formula.esq, true), dir: fnn(formula.dir, true) }
        : { tipo: "ou", esq: fnn(formula.esq, false), dir: fnn(formula.dir, false) };
    case "implica": // A→B ≡ ¬A∨B ; ¬(A→B) ≡ A∧¬B
      return negado
        ? { tipo: "e", esq: fnn(formula.esq, false), dir: fnn(formula.dir, true) }
        : { tipo: "ou", esq: fnn(formula.esq, true), dir: fnn(formula.dir, false) };
    case "equivale": { // A↔B ≡ (¬A∨B)∧(¬B∨A) ; negação troca os sinais
      const a: Formula = { tipo: "ou", esq: fnn(formula.esq, !negado), dir: fnn(formula.dir, negado) };
      const b: Formula = { tipo: "ou", esq: fnn(formula.dir, !negado), dir: fnn(formula.esq, negado) };
      return { tipo: "e", esq: a, dir: b };
    }
  }
}

/** Distribui ∨ sobre ∧. Fórmulas do tamanho da lousa; teto de segurança. */
function distribuir(formula: Formula): Clausula[] {
  switch (formula.tipo) {
    case "const": return formula.valor ? [] : [[]];
    case "var": return [[lit(formula.nome)]];
    case "nao": {
      if (formula.filho.tipo !== "var") throw new ErroLogica("forma interna inesperada ao montar a FNC");
      return [[lit(formula.filho.nome, true)]];
    }
    case "e": return [...distribuir(formula.esq), ...distribuir(formula.dir)];
    case "ou": {
      const esq = distribuir(formula.esq);
      const dir = distribuir(formula.dir);
      if (esq.length * dir.length > 4096) {
        throw new ErroLogica("a forma normal conjuntiva explodiu (mais de 4096 cláusulas) — simplifique a fórmula");
      }
      const produto: Clausula[] = [];
      for (const a of esq) for (const b of dir) produto.push([...a, ...b]);
      return produto;
    }
    default: throw new ErroLogica("conectivo inesperado ao montar a FNC");
  }
}

export function paraFNC(formula: Formula): Clausula[] {
  const brutas = distribuir(fnn(formula, false));
  const limpas: Clausula[] = [];
  const vistas = new Set<string>();
  for (const clausula of brutas) {
    const unicos = new Map<string, Literal>();
    let tautologica = false;
    for (const l of clausula) {
      const oposto = unicos.get(l.variavel);
      if (oposto && oposto.negado !== l.negado) tautologica = true;
      unicos.set(l.variavel, l);
    }
    if (tautologica) continue; // (P ∨ ¬P ∨ …) é sempre verdadeira
    const ordenada = [...unicos.values()].sort((a, b) => a.variavel.localeCompare(b.variavel));
    const chave = ordenada.map(formatarLiteral).join("|");
    if (!vistas.has(chave)) { vistas.add(chave); limpas.push(ordenada); }
  }
  return limpas;
}

// ---------- Solver SAT (DPLL) com trilha verificável ----------

export interface PassoDPLL {
  numero: number;
  tipo: "unidade" | "decisão" | "conflito" | "retrocesso" | "solução" | "insatisfazível";
  variavel?: string;
  valor?: boolean;
  motivo: string;
  atribuicao: Atribuicao;
}

export interface ResultadoSAT {
  satisfazivel: boolean;
  modelo: Atribuicao | null;
  clausulas: string[];
  passos: PassoDPLL[];
  decisoes: number;
  propagacoes: number;
  conflitos: number;
}

function simplificar(clausulas: Clausula[], atribuicao: Atribuicao): Clausula[] {
  const restantes: Clausula[] = [];
  for (const clausula of clausulas) {
    let satisfeita = false;
    const sobras: Literal[] = [];
    for (const l of clausula) {
      if (!(l.variavel in atribuicao)) sobras.push(l);
      else if (atribuicao[l.variavel] !== l.negado) { satisfeita = true; break; }
    }
    if (!satisfeita) restantes.push(sobras);
  }
  return restantes;
}

export function resolverSAT(formula: Formula): ResultadoSAT {
  const clausulas = paraFNC(formula);
  const vars = variaveis(formula);
  const passos: PassoDPLL[] = [];
  let decisoes = 0;
  let propagacoes = 0;
  let conflitos = 0;
  const registrar = (passo: Omit<PassoDPLL, "numero">) => {
    passos.push({ ...passo, numero: passos.length + 1, atribuicao: { ...passo.atribuicao } });
  };

  function dpll(atribuicao: Atribuicao): Atribuicao | null {
    // Propagação unitária até o ponto fixo.
    for (;;) {
      const restantes = simplificar(clausulas, atribuicao);
      const vazia = restantes.find((c) => c.length === 0);
      if (vazia) {
        conflitos++;
        registrar({
          tipo: "conflito",
          motivo: "uma cláusula ficou vazia: todos os literais dela são falsos nesta atribuição",
          atribuicao,
        });
        return null;
      }
      if (restantes.length === 0) return atribuicao;
      const unitaria = restantes.find((c) => c.length === 1);
      if (!unitaria) break;
      const [l] = unitaria;
      atribuicao = { ...atribuicao, [l.variavel]: !l.negado };
      propagacoes++;
      registrar({
        tipo: "unidade",
        variavel: l.variavel,
        valor: !l.negado,
        motivo: `cláusula unitária ${formatarClausula(unitaria)} força ${l.variavel} = ${!l.negado ? "V" : "F"}`,
        atribuicao,
      });
    }
    const restantes = simplificar(clausulas, atribuicao);
    const candidatas = [...new Set(restantes.flatMap((c) => c.map((l) => l.variavel)))].sort();
    const variavel = candidatas[0];
    for (const valor of [true, false]) {
      decisoes++;
      const tentativa = { ...atribuicao, [variavel]: valor };
      registrar({
        tipo: "decisão",
        variavel,
        valor,
        motivo: `nenhuma cláusula unitária; tento ${variavel} = ${valor ? "V" : "F"} (ordem alfabética, V antes de F)`,
        atribuicao: tentativa,
      });
      const resultado = dpll(tentativa);
      if (resultado) return resultado;
      registrar({
        tipo: "retrocesso",
        variavel,
        valor,
        motivo: `${variavel} = ${valor ? "V" : "F"} levou a conflito; volto atrás`,
        atribuicao,
      });
    }
    return null;
  }

  const parcial = dpll({});
  if (!parcial) {
    registrar({
      tipo: "insatisfazível",
      motivo: "todas as decisões levaram a conflito: não existe atribuição que satisfaça a fórmula",
      atribuicao: {},
    });
    return { satisfazivel: false, modelo: null, clausulas: clausulas.map(formatarClausula), passos, decisoes, propagacoes, conflitos };
  }
  // Variáveis livres (não forçadas) recebem F — a fórmula já está satisfeita.
  const modelo: Atribuicao = {};
  for (const v of vars) modelo[v] = parcial[v] ?? false;
  if (!avaliar(formula, modelo)) throw new ErroLogica("erro interno: o modelo do DPLL não satisfaz a fórmula");
  registrar({
    tipo: "solução",
    motivo: `todas as cláusulas satisfeitas; variáveis livres fixadas em F. Modelo conferido avaliando a fórmula original: ${formatar(formula)} = V`,
    atribuicao: modelo,
  });
  return { satisfazivel: true, modelo, clausulas: clausulas.map(formatarClausula), passos, decisoes, propagacoes, conflitos };
}

// ---------- Implicação lógica ----------

export interface ResultadoImplicacao {
  valida: boolean;
  premissas: string[];
  conclusao: string;
  contramodelo: Atribuicao | null;
  /** Quantos contramodelos existem (enumeração completa, se couber na tabela). */
  totalContramodelos: number | null;
  sat: ResultadoSAT;
}

/**
 * Premissas ⊢ conclusão é válida sse (premissas ∧ ¬conclusão) é
 * insatisfazível. Se for satisfazível, o modelo é um contramodelo:
 * premissas verdadeiras e conclusão falsa, conferido por avaliação.
 */
export function verificarImplicacao(premissas: Formula[], conclusao: Formula): ResultadoImplicacao {
  if (premissas.length === 0) throw new ErroLogica("informe ao menos uma premissa");
  const conjuncao = premissas.reduce((a, b) => ({ tipo: "e" as const, esq: a, dir: b }));
  const negacao: Formula = { tipo: "e", esq: conjuncao, dir: { tipo: "nao", filho: conclusao } };
  const sat = resolverSAT(negacao);
  let totalContramodelos: number | null = null;
  const vars = variaveis(negacao);
  if (vars.length <= MAX_VARIAVEIS_TABELA) {
    totalContramodelos = tabelaVerdade(negacao).linhas.filter((l) => l.resultado).length;
  }
  if (!sat.satisfazivel) {
    return {
      valida: true,
      premissas: premissas.map((p) => formatar(p)),
      conclusao: formatar(conclusao),
      contramodelo: null,
      totalContramodelos,
      sat,
    };
  }
  const contramodelo = sat.modelo as Atribuicao;
  const confere = premissas.every((p) => avaliar(p, contramodelo)) && !avaliar(conclusao, contramodelo);
  if (!confere) throw new ErroLogica("erro interno: o contramodelo não confere por avaliação");
  return {
    valida: false,
    premissas: premissas.map((p) => formatar(p)),
    conclusao: formatar(conclusao),
    contramodelo,
    totalContramodelos,
    sat,
  };
}

export function formatarAtribuicao(atribuicao: Atribuicao | null): string {
  if (!atribuicao) return "—";
  const chaves = Object.keys(atribuicao).sort();
  return chaves.length === 0 ? "(sem variáveis)" : chaves.map((k) => `${k}=${atribuicao[k] ? "V" : "F"}`).join(", ");
}
