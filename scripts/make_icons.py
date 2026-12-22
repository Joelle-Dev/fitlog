#!/usr/bin/env python3
# 用 design/fitlog-logo.png（透明背景 logo 母版）生成：
#   public/icons/icon-512.png、icon-192.png、apple-touch-icon.png、og-image.jpg、splash-*.jpg
#   design/fitlog-icon.png
# 图标与启动图用米白底（与 logo 原底色一致），避免黑色 logo 在透明底上不可见。
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from png_util import load_rgba, write_png_rgba, write_jpeg, scale_rgba, solid_canvas, paste_over

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO = os.path.join(ROOT, 'design', 'fitlog-logo.png')
LOGO_META = os.path.join(ROOT, 'design', 'fitlog-logo.json')
OUT_DIR = os.path.join(ROOT, 'public', 'icons')
DESIGN_DIR = os.path.join(ROOT, 'design')
BG = (255, 246, 239)
if os.path.exists(LOGO_META):
    _meta = json.load(open(LOGO_META))
    BG = tuple(_meta.get('bgRgb', BG))

SPLASH_SIZES = [
    (640, 1136), (750, 1334), (828, 1792), (1125, 2436), (1170, 2532),
    (1179, 2556), (1206, 2622), (1242, 2688), (1260, 2736), (1284, 2778), (1290, 2796),
    (1320, 2868), (1488, 2266), (1536, 2048), (1620, 2160), (1668, 2224),
    (1668, 2388), (2048, 2732),
]

L_W, L_H, LOGO_DATA = load_rgba(LOGO)
ASPECT = L_W / L_H
_SCALED = {}


def scaled_logo(tw, th):
    key = (tw, th)
    if key not in _SCALED:
        _SCALED[key] = scale_rgba(L_W, L_H, LOGO_DATA, tw, th) if key != (L_W, L_H) else LOGO_DATA
    return _SCALED[key]


def compose(path, w, h, logo_w):
    tw = max(1, round(logo_w))
    th = max(1, round(tw / ASPECT))
    canvas = solid_canvas(w, h, BG)
    paste_over(canvas, w, h, scaled_logo(tw, th), tw, th, w / 2, h / 2)
    if path.endswith('.jpg'):
        write_jpeg(path, w, h, canvas)
    else:
        write_png_rgba(path, w, h, canvas)


def make_icon(path, size, ratio=0.86):
    compose(path, size, size, size * ratio)


def make_splash(path, w, h):
    compose(path, w, h, min(w, h) * 0.36)


def make_og(path, w, h):
    compose(path, w, h, h * 0.6 * ASPECT)


def main():
    if not os.path.exists(LOGO):
        raise SystemExit('缺少 %s，请先执行 python3 scripts/extract_logo.py' % LOGO)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(DESIGN_DIR, exist_ok=True)
    make_icon(os.path.join(OUT_DIR, 'icon-512.png'), 512)
    make_icon(os.path.join(OUT_DIR, 'icon-192.png'), 192)
    make_icon(os.path.join(OUT_DIR, 'apple-touch-icon.png'), 180)
    make_icon(os.path.join(DESIGN_DIR, 'fitlog-icon.png'), 512)
    make_icon(os.path.join(OUT_DIR, 'icon-512-maskable.png'), 512, 0.72)
    for w, h in SPLASH_SIZES:
        make_splash(os.path.join(OUT_DIR, 'splash-%dx%d.jpg' % (w, h)), w, h)
    make_og(os.path.join(OUT_DIR, 'og-image.jpg'), 1200, 630)
    print('icons written to', OUT_DIR, '(logo %dx%d, bg #%02x%02x%02x)' % (L_W, L_H, BG[0], BG[1], BG[2]))


if __name__ == '__main__':
    main()
