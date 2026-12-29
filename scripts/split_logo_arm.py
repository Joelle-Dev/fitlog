#!/usr/bin/env python3
# 把 logo 的左下斜向胳膊拆成独立透明图层 + 去掉胳膊的底图，
# 供首页大图预览用 CSS 绕肩部旋转，模拟做哑铃。
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from png_util import load_rgba, write_png_rgba, write_jpeg, scale_rgba

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASTER = os.path.join(ROOT, 'design', 'fitlog-logo.png')
META = os.path.join(ROOT, 'design', 'fitlog-logo.json')
OUT_BODY = os.path.join(ROOT, 'public', 'icons', 'logo-body.jpg')
OUT_ARM = os.path.join(ROOT, 'public', 'icons', 'logo-arm.png')
OUT_W, OUT_H = 512, 443
DETECT_TOL = 30
# 胳膊（左下斜向块）在整个 logo 里的参考中心，1024x886 坐标
ARM_CENTER = (405, 630)
# 肩部转轴（1024x886 坐标）
PIVOT = (470, 520)


def main():
    if not os.path.exists(MASTER):
        raise SystemExit('缺少 %s，请先执行 python3 scripts/extract_logo.py' % MASTER)
    meta = json.load(open(META)) if os.path.exists(META) else {}
    bg = tuple(meta.get('bgRgb', [253, 243, 241]))
    w, h, rgba = load_rgba(MASTER)
    n = w * h
    dist = bytearray(n)
    mask = bytearray(n)
    for k in range(n):
        i = k * 4
        d = max(abs(rgba[i] - bg[0]), abs(rgba[i + 1] - bg[1]), abs(rgba[i + 2] - bg[2]))
        dist[k] = 255 if d > 255 else d
        if d >= DETECT_TOL:
            mask[k] = 1

    # 从胳膊参考点出发洪泛（屏蔽顶部物体，避免抗锯齿细线把上方圆块连进来）
    seed_x, seed_y = ARM_CENTER
    seed = seed_y * w + seed_x
    if not mask[seed]:
        # 参考点落在浅色高光里时，向四周找一个前景像素
        for r in range(1, 40):
            found = False
            for dy in range(-r, r + 1):
                for dx in (-r, r):
                    x, y = seed_x + dx, seed_y + dy
                    if 0 <= x < w and 0 <= y < h and mask[y * w + x]:
                        seed = y * w + x
                        found = True
                        break
                if found:
                    break
            if found:
                break
    visited = bytearray(n)
    visited[seed] = 1
    stack = [seed]
    pixels = []
    x0, y0, x1, y1 = w, h, -1, -1
    while stack:
        k = stack.pop()
        pixels.append(k)
        y = k // w
        x = k - y * w
        if y < 400 or x < 250 or x > 555:
            continue
        if x < x0: x0 = x
        if x > x1: x1 = x
        if y < y0: y0 = y
        if y > y1: y1 = y
        for dy in (-1, 0, 1):
            yy = y + dy
            if yy < 400 or yy >= h:
                continue
            row = yy * w
            for dx in (-1, 0, 1):
                xx = x + dx
                if xx < 250 or xx >= min(w, 556):
                    continue
                kk = row + xx
                if mask[kk] and not visited[kk]:
                    visited[kk] = 1
                    stack.append(kk)
    print("arm bbox (%d,%d)-(%d,%d), %d px" % (x0, y0, x1, y1, len(pixels)))

    # 按行填充轮廓内部（包含浅色高光细节）
    rows = {}
    for k in pixels:
        y, x = divmod(k, w)
        lo, hi = rows.get(y, (x, x))
        if x < lo: lo = x
        if x > hi: hi = x
        rows[y] = (lo, hi)

    alpha = bytearray(n)
    for y, (lo, hi) in rows.items():
        for x in range(max(0, lo - 2), min(w, hi + 3)):
            k = y * w + x
            if lo <= x <= hi:
                alpha[k] = 255
            else:
                a = min(255, int(dist[k] * 255 / 60))
                if a > alpha[k]:
                    alpha[k] = a

    arm_buf = bytearray(n * 4)
    body_buf = bytearray(rgba)
    for k in range(n):
        a = alpha[k]
        if not a:
            continue
        i = k * 4
        arm_buf[i] = rgba[i]
        arm_buf[i + 1] = rgba[i + 1]
        arm_buf[i + 2] = rgba[i + 2]
        arm_buf[i + 3] = a
        f = a / 255.0
        body_buf[i] = int(round(rgba[i] * (1 - f) + bg[0] * f))
        body_buf[i + 1] = int(round(rgba[i + 1] * (1 - f) + bg[1] * f))
        body_buf[i + 2] = int(round(rgba[i + 2] * (1 - f) + bg[2] * f))
        body_buf[i + 3] = 255

    arm_out = scale_rgba(w, h, arm_buf, OUT_W, OUT_H)
    body_out = scale_rgba(w, h, body_buf, OUT_W, OUT_H)
    write_png_rgba(OUT_ARM, OUT_W, OUT_H, arm_out)
    write_jpeg(OUT_BODY, OUT_W, OUT_H, body_out, quality=88)
    print('wrote %s (%dx%d)' % (OUT_ARM, OUT_W, OUT_H))
    print('wrote %s (%dx%d)' % (OUT_BODY, OUT_W, OUT_H))
    print('pivot %.2f%% %.2f%%' % (PIVOT[0] * 100.0 / w, PIVOT[1] * 100.0 / h))


if __name__ == '__main__':
    main()
