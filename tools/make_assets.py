#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 909.

Cena: a lousa de demonstração (moldura de madeira, lousa verde-escura,
passos numerados a giz, bandeja com giz e apagador) com os dados
reais da demo determinística:
  - modus ponens (P -> Q) & P -> Q: tautologia, 4/4 linhas verdadeiras
  - P -> Q: contingente, 3/4 · P & !P: contradição, 0/2
  - SAT: modelo P=V, Q=F, R=V em 4 passos do DPLL
  - P->Q ; Q ⊢ P inválida, contramodelo P=F, Q=V
O GIF (12 quadros) anima o giz escrevendo os passos, um a um.
Requer Pillow (só para gerar os assets; o agente é TypeScript puro).
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
ASSETS = RAIZ / "assets"
L, A = 820, 460

PAREDE = (217, 207, 182)
MADEIRA = (107, 74, 43)
MADEIRA_CLARA = (138, 101, 60)
LOUSA = (35, 66, 51)
LOUSA_ESCURA = (28, 52, 40)
GIZ = (244, 241, 228)
GIZ_SUAVE = (207, 224, 210)
GIZ_AMARELO = (242, 212, 146)
GIZ_ROSA = (240, 185, 164)

FONTE_GIZ = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Oblique.ttf"
FONTE_GIZ_FORTE = "/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf"
FONTE_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


PASSOS = [
    ("1. ((P → Q) ∧ P) → Q", GIZ, FONTE_MONO, 21),
    ("   tautologia — 4/4 linhas verdadeiras", GIZ_SUAVE, FONTE_GIZ, 19),
    ("2. P → Q  contingente (3/4) · P ∧ ¬P  contradição (0/2)", GIZ, FONTE_GIZ, 19),
    ("3. SAT (DPLL): modelo P=V, Q=F, R=V em 4 passos", GIZ, FONTE_GIZ, 19),
    ("4. P → Q ; P ⊢ Q   válida ∴", GIZ_AMARELO, FONTE_GIZ_FORTE, 20),
    ("5. P → Q ; Q ⊢ P   inválida — contramodelo P=F, Q=V", GIZ_ROSA, FONTE_GIZ, 19),
]


def desenhar_lousa(passos_visiveis, giz_xy=None):
    img = Image.new("RGB", (L, A), PAREDE)
    d = ImageDraw.Draw(img, "RGBA")
    # moldura de madeira
    d.rounded_rectangle([26, 22, L - 26, A - 34], radius=10, fill=MADEIRA)
    d.rounded_rectangle([26, 22, L - 26, 40], radius=8, fill=MADEIRA_CLARA)
    # lousa verde com borrões de giz apagado
    d.rectangle([44, 40, L - 44, A - 62], fill=LOUSA)
    for cx, cy, r in [(180, 120, 110), (620, 300, 140), (470, 90, 80), (250, 330, 90)]:
        d.ellipse([cx - r, cy - r // 2, cx + r, cy + r // 2], fill=(244, 241, 228, 16))
    d.rectangle([44, 40, L - 44, A - 62], outline=LOUSA_ESCURA, width=3)

    d.text((70, 58), "ARA 909 · Raciocínio", font=fonte(FONTE_GIZ_FORTE, 34), fill=GIZ)
    d.text((72, 100), "quem prova, não chuta ∴", font=fonte(FONTE_GIZ, 20), fill=GIZ_SUAVE)
    d.text((L - 196, 62), "aula nº 909", font=fonte(FONTE_GIZ, 17), fill=GIZ_SUAVE)
    d.text((L - 196, 86), "lógica proposicional", font=fonte(FONTE_GIZ, 15), fill=GIZ_SUAVE)
    for x in range(70, L - 70, 14):  # risco pontilhado de giz
        d.line([x, 134, x + 7, 134], fill=GIZ, width=3)

    y = 152
    for texto, cor, caminho, tamanho in PASSOS[:passos_visiveis]:
        d.text((76, y), texto, font=fonte(caminho, tamanho), fill=cor)
        y += 38

    d.text(
        (76, A - 96),
        "lógica proposicional clássica — sem IA, sem LLM",
        font=fonte(FONTE_GIZ, 16),
        fill=GIZ_SUAVE,
    )

    # bandeja com giz e apagador
    d.rounded_rectangle([20, A - 40, L - 20, A - 16], radius=6, fill=MADEIRA_CLARA)
    d.rounded_rectangle([20, A - 40, L - 20, A - 32], radius=4, fill=(150, 111, 66))
    d.rounded_rectangle([110, A - 34, 168, A - 25], radius=4, fill=GIZ)
    d.rounded_rectangle([190, A - 34, 242, A - 25], radius=4, fill=GIZ_AMARELO)
    d.rounded_rectangle([L - 170, A - 42, L - 92, A - 24], radius=3, fill=(122, 95, 61))
    d.rectangle([L - 170, A - 30, L - 92, A - 24], fill=(46, 42, 38))

    if giz_xy is not None:  # giz escrevendo, inclinado
        gx, gy = giz_xy
        d.polygon(
            [(gx, gy), (gx + 10, gy - 4), (gx + 34, gy - 34), (gx + 24, gy - 38)],
            fill=GIZ,
            outline=(200, 196, 180),
        )
        d.ellipse([gx - 3, gy - 3, gx + 3, gy + 3], fill=(255, 253, 242))
    return img


def main():
    ASSETS.mkdir(exist_ok=True)
    print_png = desenhar_lousa(len(PASSOS))
    print_png.save(ASSETS / "print.png")

    quadros = []
    # 12 quadros: lousa vazia, giz escreve passo a passo, quadro final parado.
    sequencia = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 6]
    for i, visiveis in enumerate(sequencia):
        if i == len(sequencia) - 1:
            quadro = desenhar_lousa(visiveis)  # quadro final, giz na bandeja
        elif visiveis == 0:
            quadro = desenhar_lousa(0, giz_xy=(90, 176))
        else:
            # giz avançando pela linha que acabou de ser escrita
            y = 152 + (visiveis - 1) * 38 + 24
            x = 300 if i % 2 == 1 else 580
            quadro = desenhar_lousa(visiveis, giz_xy=(x, y))
        quadros.append(quadro)
    quadros[0].save(
        ASSETS / "demo.gif",
        save_all=True,
        append_images=quadros[1:],
        duration=[500] + [420] * 9 + [700, 1400],
        loop=0,
    )
    print(f"print.png e demo.gif ({len(quadros)} quadros) gravados em {ASSETS}")


if __name__ == "__main__":
    main()
