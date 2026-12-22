#!/usr/bin/env python3
# 从 design/fit-source.jpeg 生成 logo 图（保留原图全部像素与底色，不透明 PNG）：
#   1. 用 sips 把 JPEG 转 PNG 读取像素
#   2. 估计底色 → 找与主体分离的小角标 / 水印（连通域）
#   3. 只把这些小角标涂成底色（主体像素一律不动，浅色渐变 / 高光 / 彩色全保留）
#   4. 按主体包围盒 + 均匀留边裁剪
#   5. 输出 design/fitlog-logo.png（1024 母版）、public/icons/logo.jpg（512 应用内 logo，JPEG 体积更小）
#      以及 design/fitlog-logo.json（记录底色，供 make_icons.py 使用）
import json
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from png_util import load_rgba, write_png_rgba, write_jpeg, scale_rgba

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'design', 'fit-source.jpeg')
MASTER = os.path.join(ROOT, 'design', 'fitlog-logo.png')
PUBLIC = os.path.join(ROOT, 'public', 'icons', 'logo.jpg')
META = os.path.join(ROOT, 'design', 'fitlog-logo.json')

DETECT_TOL = 30           # 与底色最大通道差 ≥ 此值算作内容（用于找主体与角标）
MAIN_AREA_RATIO = 0.002   # 面积占比 ≥ 此值的连通域视为主体
STRAY_MARGIN = 16         # 主体包围盒外扩容差，用于判断哪些小连通域属于主体
CROP_MARGIN_RATIO = 0.06  # 裁剪留边 = 主体最长边 × 6%
MASTER_SIDE = 1024
PUBLIC_SIDE = 512


def to_png():
    tmp = tempfile.NamedTemporaryFile(suffix='.png', delete=False)
    tmp.close()
    subprocess.run(
        ['sips', '-s', 'format', 'png', SRC, '--out', tmp.name],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL
    )
    return tmp.name


def estimate_bg(w, h, rgba):
    vals = [[], [], []]
    for x in range(0, w, 2):
        for y in (0, 1, h - 2, h - 1):
            i = (y * w + x) * 4
            for c in range(3):
                vals[c].append(rgba[i + c])
    for y in range(0, h, 2):
        for x in (0, 1, w - 2, w - 1):
            i = (y * w + x) * 4
            for c in range(3):
                vals[c].append(rgba[i + c])
    return tuple(sorted(v)[len(v) // 2] for v in vals)


def main():
    png_path = to_png()
    w, h, rgba = load_rgba(png_path)
    os.unlink(png_path)
    br, bg, bb = estimate_bg(w, h, rgba)
    print('source %dx%d, bg ≈ #%02x%02x%02x' % (w, h, br, bg, bb))

    n = w * h
    dist = bytearray(n)
    for k in range(n):
        i = k * 4
        m = abs(rgba[i] - br)
        t = abs(rgba[i + 1] - bg)
        if t > m:
            m = t
        t = abs(rgba[i + 2] - bb)
        if t > m:
            m = t
        dist[k] = 255 if m > 255 else m

    # 内容连通域（8 邻接），用逐像素栈扫描
    mask = bytearray(1 if v >= DETECT_TOL else 0 for v in dist)
    visited = bytearray(n)
    comps = []  # (area, x0, y0, x1, y1, pixels)
    for start in range(n):
        if not mask[start] or visited[start]:
            continue
        visited[start] = 1
        stack = [start]
        pixels = []
        area = 0
        x0, y0, x1, y1 = w, h, -1, -1
        while stack:
            k = stack.pop()
            pixels.append(k)
            area += 1
            y = k // w
            x = k - y * w
            if x < x0:
                x0 = x
            if x > x1:
                x1 = x
            if y < y0:
                y0 = y
            if y > y1:
                y1 = y
            for dy in (-1, 0, 1):
                yy = y + dy
                if yy < 0 or yy >= h:
                    continue
                row = yy * w
                for dx in (-1, 0, 1):
                    xx = x + dx
                    if xx < 0 or xx >= w:
                        continue
                    kk = row + xx
                    if mask[kk] and not visited[kk]:
                        visited[kk] = 1
                        stack.append(kk)
        comps.append((area, x0, y0, x1, y1, pixels))

    if not comps:
        raise SystemExit('没有检测到前景内容')

    threshold = max(400, int(n * MAIN_AREA_RATIO))
    main_comps = [c for c in comps if c[0] >= threshold] or [max(comps, key=lambda c: c[0])]
    mx0 = min(c[1] for c in main_comps)
    my0 = min(c[2] for c in main_comps)
    mx1 = max(c[3] for c in main_comps)
    my1 = max(c[4] for c in main_comps)

    # 主体之外的小连通域（角标 / 水印）→ 只把这些像素涂成底色
    painted = 0
    for area, x0, y0, x1, y1, pixels in comps:
        if area >= threshold:
            continue
        cx = (x0 + x1) / 2.0
        cy = (y0 + y1) / 2.0
        if mx0 - STRAY_MARGIN <= cx <= mx1 + STRAY_MARGIN and my0 - STRAY_MARGIN <= cy <= my1 + STRAY_MARGIN:
            continue
        for k in pixels:
            i = k * 4
            rgba[i] = br
            rgba[i + 1] = bg
            rgba[i + 2] = bb
        painted += area
    print('components: %d, main: %d, painted stray/watermark pixels: %d' % (len(comps), len(main_comps), painted))

    # 裁剪：主体包围盒 + 均匀留边
    margin = int(round(max(mx1 - mx0 + 1, my1 - my0 + 1) * CROP_MARGIN_RATIO))
    cx0 = max(0, mx0 - margin)
    cy0 = max(0, my0 - margin)
    cx1 = min(w, mx1 + 1 + margin)
    cy1 = min(h, my1 + 1 + margin)
    cw = cx1 - cx0
    ch = cy1 - cy0

    crop = bytearray(cw * ch * 4)
    for yy in range(ch):
        src = ((cy0 + yy) * w + cx0) * 4
        crop[yy * cw * 4:(yy + 1) * cw * 4] = rgba[src:src + cw * 4]
    for k in range(cw * ch):
        crop[k * 4 + 3] = 255

    # 母版（最长边 1024）+ 应用内 logo（最长边 512）
    side = max(cw, ch)
    ms = min(1.0, MASTER_SIDE / side)
    mw, mh = max(1, round(cw * ms)), max(1, round(ch * ms))
    write_png_rgba(MASTER, mw, mh, scale_rgba(cw, ch, crop, mw, mh))

    ps = min(1.0, PUBLIC_SIDE / side)
    pw, ph = max(1, round(cw * ps)), max(1, round(ch * ps))
    write_jpeg(PUBLIC, pw, ph, scale_rgba(cw, ch, crop, pw, ph))

    with open(META, 'w') as fh:
        json.dump(
            {
                'bg': '#%02x%02x%02x' % (br, bg, bb),
                'bgRgb': [br, bg, bb],
                'width': mw,
                'height': mh,
                'opaque': True
            },
            fh,
            ensure_ascii=False
        )
        fh.write('\n')

    print('main bbox (%d,%d)-(%d,%d), margin %d → crop %dx%d (%d,%d) → master %dx%d, logo %dx%d' % (
        mx0, my0, mx1, my1, margin, cw, ch, cx0, cy0, mw, mh, pw, ph))
    print('written:', MASTER)
    print('written:', PUBLIC)
    print('written:', META)


if __name__ == '__main__':
    main()
