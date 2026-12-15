// grafico.ts — SVG determinístico do ARA 909, gerado pelo próprio
// código: a lousa com as linhas verdadeiras de cada fórmula da demo,
// desenhadas como barras de giz. O CI confere byte a byte contra
// assets/grafico.svg.

import { executarDemo } from "./demo.ts";
import { analisarFormula, classificar, formatar } from "./logica.ts";
import { lerExemplo } from "./demo.ts";

function escapar(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function gerarGrafico(): string {
  const exemplo = lerExemplo();
  const demo = executarDemo();
  const itens = [
    ...demo.classificacoes.map((i) => ({
      rotulo: i.formula,
      verdadeiras: i.classificacao.verdadeiras,
      linhas: i.classificacao.linhas,
      nota: i.classificacao.classe,
    })),
    (() => {
      const c = classificar(analisarFormula(exemplo["sat"]));
      return {
        rotulo: "fórmula do SAT (P, Q, R)",
        verdadeiras: c.verdadeiras,
        linhas: c.linhas,
        nota: "SAT: modelo P=V, Q=F, R=V",
      };
    })(),
  ];

  const largura = 820;
  const altura = 460;
  const x0 = 330;
  const larguraMax = 380;
  const y0 = 150;
  const passo = 68;

  const barras = itens
    .map((item, i) => {
      const y = y0 + i * passo;
      const w = Math.round((larguraMax * item.verdadeiras) / item.linhas);
      return [
        `  <text x="64" y="${y + 6}" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="17" fill="#f4f1e4">${i + 1}. ${escapar(item.rotulo)}</text>`,
        `  <text x="64" y="${y + 30}" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="14" fill="#b9cdbd">${escapar(item.nota)}</text>`,
        `  <rect x="${x0}" y="${y - 16}" width="${larguraMax}" height="24" fill="none" stroke="#8fae97" stroke-width="1.5" stroke-dasharray="6 5"/>`,
        w > 0
          ? `  <rect x="${x0}" y="${y - 16}" width="${w}" height="24" fill="#f4f1e4" opacity="0.92"/>`
          : `  <text x="${x0 + 8}" y="${y + 2}" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="15" fill="#e8b4a0">nenhuma linha verdadeira</text>`,
        `  <text x="${x0 + larguraMax + 14}" y="${y + 2}" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="18" fill="#f4f1e4">${item.verdadeiras}/${item.linhas}</text>`,
      ].join("\n");
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Linhas verdadeiras das fórmulas da demonstração do ARA 909, em giz numa lousa">
  <rect width="${largura}" height="${altura}" fill="#6b4a2b"/>
  <rect x="14" y="14" width="${largura - 28}" height="${altura - 28}" fill="#7d5836"/>
  <rect x="30" y="30" width="${largura - 60}" height="${altura - 60}" fill="#234233"/>
  <rect x="30" y="30" width="${largura - 60}" height="${altura - 60}" fill="none" stroke="#1a3327" stroke-width="3"/>
  <text x="64" y="82" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="30" fill="#f7f4e6">ARA 909 · Raciocínio</text>
  <text x="64" y="112" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="17" fill="#cfe0d2">linhas verdadeiras da tabela-verdade de cada fórmula da demo</text>
  <line x1="64" y1="126" x2="756" y2="126" stroke="#f4f1e4" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>
${barras}
  <rect x="30" y="${altura - 44}" width="${largura - 60}" height="14" fill="#8a653c"/>
  <rect x="120" y="${altura - 50}" width="54" height="9" rx="4" fill="#f7f4e6" transform="rotate(-3 147 ${altura - 46})"/>
  <rect x="640" y="${altura - 56}" width="74" height="16" rx="3" fill="#5d4a33"/>
  <rect x="640" y="${altura - 44}" width="74" height="5" fill="#2e2a26"/>
  <text x="64" y="${altura - 58}" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="14" fill="#b9cdbd">∴ quem prova, não chuta — lógica proposicional clássica, sem IA</text>
</svg>
`;
}
