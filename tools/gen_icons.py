#!/usr/bin/env python3
"""마트연합회 POP 스튜디오 아이콘 생성 (PWA 192/512/maskable)."""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "icons")
os.makedirs(OUT, exist_ok=True)

FONT_BOLD = "/usr/local/lib/python3.12/site-packages/matplotlib/mpl-data/fonts/ttf/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/local/lib/python3.12/site-packages/matplotlib/mpl-data/fonts/ttf/DejaVuSans.ttf"


def rounded(size, radius, top="#F5354A", bottom="#B31322"):
    img = Image.new("RGB", (size, size), bottom)
    grad = Image.new("RGB", (1, size))
    for y in range(size):
        t = y / max(1, size - 1)
        a = tuple(int(int(top[i:i + 2], 16) * (1 - t) + int(bottom[i:i + 2], 16) * t) for i in (1, 3, 5))
        grad.putpixel((0, y), a)
    grad = grad.resize((size, size))
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    img.paste(grad, (0, 0), mask)
    return img, mask


def make(size, maskable=False):
    img, mask = rounded(size, 0 if maskable else int(size * 0.22))
    d = ImageDraw.Draw(img)
    # 안전 여백
    pad = int(size * (0.20 if maskable else 0.10))
    # 흰 카드
    box = [pad, pad + int(size * 0.02), size - pad, size - pad - int(size * 0.02)]
    d.rounded_rectangle(box, radius=int(size * 0.10), fill="#FFFFFF")
    inner_w = box[2] - box[0]
    # MU
    f1 = ImageFont.truetype(FONT_BOLD, int(size * 0.30))
    txt = "MU"
    tw = d.textbbox((0, 0), txt, font=f1)
    w = tw[2] - tw[0]
    d.text(((size - w) / 2 - tw[0], box[1] + int(size * 0.06)), txt, font=f1, fill="#E11D2E")
    # POP STUDIO
    f2 = ImageFont.truetype(FONT_BOLD, int(size * 0.105))
    t2 = "POP STUDIO"
    b2 = d.textbbox((0, 0), t2, font=f2)
    d.text(((size - (b2[2] - b2[0])) / 2 - b2[0], box[1] + int(size * 0.40)), t2, font=f2, fill="#14161C")
    # 붉은 라인
    lw = int(inner_w * 0.38)
    ly = box[1] + int(size * 0.56)
    d.rounded_rectangle([(size - lw) // 2, ly, (size + lw) // 2, ly + max(4, int(size * 0.018))],
                        radius=int(size * 0.01), fill="#E11D2E")
    # 작은 글씨
    f3 = ImageFont.truetype(FONT_REG, int(size * 0.062))
    t3 = "MART UNION"
    b3 = d.textbbox((0, 0), t3, font=f3)
    d.text(((size - (b3[2] - b3[0])) / 2 - b3[0], ly + int(size * 0.06)), t3, font=f3, fill="#8B919D")
    img.save(os.path.join(OUT, "maskable-512.png" if maskable else f"icon-{size}.png"), "PNG")
    print("saved", size, maskable)


make(192)
make(512)
make(512, maskable=True)
