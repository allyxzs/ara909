// pagina.ts — a lousa de demonstração do ARA 909.
//
// Objeto único: moldura de madeira, lousa verde-escura com borrões de
// giz apagado, passos numerados escritos a giz, bandeja com giz e
// apagador. HTML/CSS/JS inline, sem CDN e sem fonte externa; os
// botões chamam a API local (127.0.0.1) e escrevem o resultado na lousa.

export function paginaHtml(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 909 · Raciocínio — lousa de demonstração</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; padding: 26px 16px 40px;
    background:
      radial-gradient(900px 500px at 50% -80px, #e8e0cc, transparent),
      repeating-linear-gradient(0deg, #d9cfb6 0 3px, #d2c7ab 3px 6px);
    font-family: "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive;
    color: #f4f1e4;
  }
  .moldura {
    max-width: 1060px; margin: 0 auto; padding: 18px 18px 0;
    background: linear-gradient(145deg, #8a653c, #6b4a2b 40%, #7d5836 70%, #5d3f22);
    border-radius: 10px;
    box-shadow: 0 24px 50px rgba(60,42,18,.45), inset 0 2px 3px rgba(255,235,200,.5), inset 0 -3px 6px rgba(0,0,0,.35);
  }
  .lousa {
    position: relative; border-radius: 4px; padding: 26px 34px 30px;
    background:
      radial-gradient(420px 150px at 18% 22%, rgba(244,241,228,.10), transparent 70%),
      radial-gradient(520px 190px at 82% 68%, rgba(244,241,228,.08), transparent 70%),
      radial-gradient(300px 120px at 60% 12%, rgba(244,241,228,.06), transparent 70%),
      linear-gradient(160deg, #2a4d3a, #234233 55%, #1e3a2c);
    box-shadow: inset 0 0 60px rgba(0,0,0,.45), inset 0 0 6px rgba(0,0,0,.6);
    text-shadow: 0 0 1px rgba(244,241,228,.65);
  }
  .aula { position: absolute; top: 18px; right: 30px; text-align: right; color: #cfe0d2; font-size: 15px; transform: rotate(1.2deg); }
  h1 { margin: 0; font-size: 40px; font-weight: 400; letter-spacing: .5px; }
  h1 .num { color: #f2d492; }
  .slogan { margin: 2px 0 0 4px; font-size: 19px; color: #cfe0d2; transform: rotate(-.4deg); }
  .risco { border: 0; border-top: 3px dotted rgba(244,241,228,.75); margin: 16px 0 20px; }
  .quadro { display: grid; grid-template-columns: 1fr 1.15fr; gap: 34px; }
  @media (max-width: 820px) { .quadro { grid-template-columns: 1fr; } .aula { display: none; } }
  h2 { font-size: 21px; font-weight: 400; margin: 0 0 10px; color: #f2d492; }
  label { display: block; font-size: 15px; color: #cfe0d2; margin: 14px 0 4px; }
  input {
    width: 100%; background: transparent; border: 0; border-bottom: 2px dashed rgba(244,241,228,.55);
    color: #fffdf2; font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
    font-size: 18px; padding: 6px 2px; outline: none;
  }
  input:focus { border-bottom: 2px solid #f2d492; }
  .dica { font-size: 13.5px; color: #a9c4ae; margin-top: 6px; line-height: 1.5; }
  .botoes { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 12px; }
  button {
    font: inherit; font-size: 16px; color: #f4f1e4; background: transparent;
    border: 2px solid rgba(244,241,228,.8); border-radius: 999px; padding: 5px 18px;
    cursor: pointer; transform: rotate(-.5deg);
  }
  button:hover { background: rgba(244,241,228,.14); }
  button:active { transform: rotate(.4deg) scale(.98); }
  .divisor { border-left: 3px dotted rgba(244,241,228,.4); padding-left: 30px; }
  @media (max-width: 820px) { .divisor { border-left: 0; padding-left: 0; border-top: 3px dotted rgba(244,241,228,.4); padding-top: 20px; } }
  ol.passos { margin: 0; padding-left: 30px; line-height: 1.55; font-size: 16.5px; }
  ol.passos li { margin: 7px 0; }
  ol.passos li::marker { color: #f2d492; }
  .mono { font-family: ui-monospace, "Cascadia Mono", Consolas, monospace; font-size: 15.5px; }
  .veredito { font-size: 21px; margin: 0 0 8px; }
  .veredito b { color: #f2d492; font-weight: 400; text-decoration: underline wavy rgba(242,212,146,.7) 2px; text-underline-offset: 5px; }
  .erro { color: #f0b9a4; }
  table { border-collapse: collapse; margin-top: 12px; font-family: ui-monospace, Consolas, monospace; font-size: 15px; }
  th, td { border: 1.5px solid rgba(244,241,228,.55); padding: 4px 13px; text-align: center; }
  th { color: #f2d492; font-weight: 400; }
  td.v { color: #bfe3c0; } td.f { color: #f0b9a4; }
  .bandeja {
    height: 26px; margin: 0 -6px; position: relative;
    background: linear-gradient(180deg, #966f42, #6b4a2b);
    border-radius: 0 0 8px 8px; box-shadow: inset 0 3px 4px rgba(255,235,200,.35), 0 6px 10px rgba(60,42,18,.35);
  }
  .giz { position: absolute; bottom: 8px; width: 56px; height: 9px; border-radius: 5px; background: linear-gradient(180deg,#fffdf2,#ddd8c4); box-shadow: 0 2px 3px rgba(0,0,0,.35); }
  .giz.amarelo { background: linear-gradient(180deg,#f7e3a1,#e3c877); }
  .apagador { position: absolute; bottom: 6px; right: 70px; width: 78px; height: 18px; border-radius: 3px; background: linear-gradient(180deg,#7a5f3d 0 62%,#2e2a26 62% 100%); box-shadow: 0 2px 4px rgba(0,0,0,.4); }
  .rodape { max-width: 1060px; margin: 14px auto 0; color: #6d5b3a; font-size: 14.5px; text-align: center; }
</style>
</head>
<body>
<div class="moldura">
  <main class="lousa">
    <div class="aula">aula nº 909<br>lógica proposicional</div>
    <h1>ARA <span class="num">909</span> · Raciocínio</h1>
    <p class="slogan">quem prova, não chuta ∴</p>
    <hr class="risco">
    <div class="quadro">
      <section>
        <h2>escreva uma fórmula</h2>
        <label for="formula">fórmula</label>
        <input id="formula" value="((P -> Q) &amp; P) -> Q" spellcheck="false">
        <p class="dica">conectivos: ! negação · &amp; e · | ou · -&gt; implica · &lt;-&gt; equivale
        (também valem ¬ ∧ ∨ → ↔). Variáveis: P, Q, Chuva… e true/false.</p>
        <div class="botoes">
          <button id="btn-analisar" type="button">tabela + classificação</button>
          <button id="btn-sat" type="button">resolver SAT (DPLL)</button>
        </div>

        <h2 style="margin-top:30px">ou teste uma implicação</h2>
        <label for="premissas">premissas (separadas por ;)</label>
        <input id="premissas" value="P -> Q ; Q" spellcheck="false">
        <label for="conclusao">conclusão</label>
        <input id="conclusao" value="P" spellcheck="false">
        <div class="botoes">
          <button id="btn-implica" type="button">premissas ⊢ conclusão?</button>
        </div>
        <p class="dica">se a implicação for inválida, a lousa mostra um contramodelo:
        premissas verdadeiras e conclusão falsa.</p>
      </section>

      <section class="divisor" aria-live="polite">
        <h2>demonstração, passo a passo</h2>
        <div id="resultado"><p>apagando a lousa…</p></div>
      </section>
    </div>
  </main>
  <div class="bandeja">
    <span class="giz" style="left:90px; transform:rotate(-3deg)"></span>
    <span class="giz amarelo" style="left:170px; transform:rotate(2deg)"></span>
    <span class="apagador"></span>
  </div>
</div>
<p class="rodape">lógica proposicional clássica determinística, rodando só nesta máquina (127.0.0.1:9090) — sem IA, sem LLM, sem nuvem. Cada passo pode ser conferido à mão.</p>

<script>
var resultado = document.getElementById("resultado");
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function atribuicao(a) {
  if (!a) return "—";
  var chaves = Object.keys(a).sort();
  if (!chaves.length) return "(sem variáveis)";
  return chaves.map(function (k) { return k + "=" + (a[k] ? "V" : "F"); }).join(", ");
}
function passosHtml(passos) {
  return "<ol class='passos'>" + passos.map(function (p) {
    return "<li><span class='mono'>[" + esc(p.tipo) + "]</span> " + esc(p.motivo) + "</li>";
  }).join("") + "</ol>";
}
async function chamar(caminho, corpo) {
  var r = await fetch(caminho, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corpo)
  });
  var dados = await r.json();
  if (!r.ok) throw new Error(dados.erro || ("HTTP " + r.status));
  return dados;
}
function mostrarErro(erro) {
  resultado.innerHTML = "<p class='veredito erro'>giz quebrou: " + esc(erro.message) + "</p>" +
    "<p>Confira os parênteses e os conectivos (! &amp; | -&gt; &lt;-&gt;) e tente de novo.</p>";
}
async function analisar() {
  try {
    var d = await chamar("/api/analisar", { formula: document.getElementById("formula").value });
    var c = d.classificacao;
    var html = "<p class='veredito'><span class='mono'>" + esc(d.formula) + "</span> é <b>" + esc(c.classe) + "</b></p>" +
      "<ol class='passos'>" +
      "<li>variáveis: " + esc(c.variaveis.join(", ") || "nenhuma") + " → " + c.linhas + " linhas na tabela</li>" +
      "<li>linhas verdadeiras: " + c.verdadeiras + " · falsas: " + c.falsas + "</li>" +
      (c.exemploVerdadeiro ? "<li>exemplo verdadeiro: <span class='mono'>" + esc(atribuicao(c.exemploVerdadeiro)) + "</span></li>" : "") +
      (c.exemploFalso ? "<li>exemplo falso: <span class='mono'>" + esc(atribuicao(c.exemploFalso)) + "</span></li>" : "") +
      "</ol>";
    if (d.tabela) {
      html += "<table><tr>" + d.tabela.variaveis.map(function (v) { return "<th>" + esc(v) + "</th>"; }).join("") +
        "<th>fórmula</th></tr>" + d.tabela.linhas.map(function (linha) {
          return "<tr>" + d.tabela.variaveis.map(function (v) {
            return "<td class='" + (linha.atribuicao[v] ? "v" : "f") + "'>" + (linha.atribuicao[v] ? "V" : "F") + "</td>";
          }).join("") + "<td class='" + (linha.resultado ? "v" : "f") + "'>" + (linha.resultado ? "V" : "F") + "</td></tr>";
        }).join("") + "</table>";
    }
    resultado.innerHTML = html;
  } catch (erro) { mostrarErro(erro); }
}
async function sat() {
  try {
    var d = await chamar("/api/sat", { formula: document.getElementById("formula").value });
    var s = d.sat;
    resultado.innerHTML =
      "<p class='veredito'><span class='mono'>" + esc(d.formula) + "</span>: <b>" +
      (s.satisfazivel ? "satisfazível" : "insatisfazível") + "</b></p>" +
      "<ol class='passos'><li>forma normal conjuntiva: <span class='mono'>" + esc(s.clausulas.join(" ∧ ")) + "</span></li>" +
      (s.modelo ? "<li>modelo: <span class='mono'>" + esc(atribuicao(s.modelo)) + "</span></li>" : "") + "</ol>" +
      "<h2 style='margin-top:18px'>trilha do DPLL</h2>" + passosHtml(s.passos);
  } catch (erro) { mostrarErro(erro); }
}
async function implica() {
  try {
    var d = await chamar("/api/implica", {
      premissas: document.getElementById("premissas").value,
      conclusao: document.getElementById("conclusao").value
    });
    var html = "<p class='veredito'><span class='mono'>" + esc(d.premissas.join(" ; ")) + " ⊢ " + esc(d.conclusao) +
      "</span>: <b>" + (d.valida ? "válida ∴" : "inválida") + "</b></p><ol class='passos'>";
    if (d.valida) {
      html += "<li>premissas ∧ ¬conclusão é insatisfazível (" + d.totalContramodelos + " contramodelos)</li>" +
        "<li>logo, sempre que as premissas são verdadeiras, a conclusão também é</li>";
    } else {
      html += "<li>contramodelo: <span class='mono'>" + esc(atribuicao(d.contramodelo)) + "</span></li>" +
        "<li>nessa atribuição as premissas são verdadeiras e a conclusão é falsa (" +
        d.totalContramodelos + " contramodelo(s) no total)</li>";
    }
    html += "</ol><h2 style='margin-top:18px'>trilha do DPLL sobre premissas ∧ ¬conclusão</h2>" + passosHtml(d.sat.passos);
    resultado.innerHTML = html;
  } catch (erro) { mostrarErro(erro); }
}
document.getElementById("btn-analisar").addEventListener("click", analisar);
document.getElementById("btn-sat").addEventListener("click", sat);
document.getElementById("btn-implica").addEventListener("click", implica);
analisar();
</script>
</body>
</html>
`;
}
