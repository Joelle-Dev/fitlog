#!/usr/bin/env python3
# 纯标准库 PNG 读写 + 缩放/合成，供 logo 提取与图标生成脚本共用。
import os
import struct
import subprocess
import tempfile
import zlib


def load_rgba(path):
    """读取 PNG，返回 (w, h, bytearray RGBA)。支持 8-bit 灰度/RGB/RGBA。"""
    data = open(path, 'rb').read()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('not a png: %s' % path)
    pos = 8
    idat = b''
    w = h = bit = ctype = None
    while pos < len(data):
        length = struct.unpack('>I', data[pos:pos + 4])[0]
        tag = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + length]
        pos += 12 + length
        if tag == b'IHDR':
            w, h, bit, ctype = struct.unpack('>IIBB', chunk[:10])
        elif tag == b'IDAT':
            idat += chunk
    if bit != 8 or ctype not in (0, 2, 4, 6):
        raise ValueError('unsupported png format bit=%s ctype=%s' % (bit, ctype))

    ch = {0: 1, 2: 3, 4: 2, 6: 4}[ctype]
    raw = zlib.decompress(idat)
    stride = w * ch
    out = bytearray(h * stride)
    prev = bytearray(stride)
    p = 0
    for y in range(h):
        f = raw[p]
        p += 1
        line = bytearray(raw[p:p + stride])
        p += stride
        if f == 1:
            for i in range(ch, stride):
                line[i] = (line[i] + line[i - ch]) & 255
        elif f == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 255
        elif f == 3:
            for i in range(stride):
                left = line[i - ch] if i >= ch else 0
                line[i] = (line[i] + ((left + prev[i]) >> 1)) & 255
        elif f == 4:
            for i in range(stride):
                a = line[i - ch] if i >= ch else 0
                b = prev[i]
                c = prev[i - ch] if i >= ch else 0
                pa = abs(b - c)
                pb = abs(a - c)
                pc = abs(a + b - 2 * c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        out[y * stride:(y + 1) * stride] = line
        prev = line

    # 转成 RGBA
    rgba = bytearray(w * h * 4)
    if ch == 4:
        rgba[:] = out
    elif ch == 3:
        for k in range(w * h):
            rgba[k * 4] = out[k * 3]
            rgba[k * 4 + 1] = out[k * 3 + 1]
            rgba[k * 4 + 2] = out[k * 3 + 2]
            rgba[k * 4 + 3] = 255
    elif ch == 2:
        for k in range(w * h):
            g = out[k * 2]
            rgba[k * 4] = g
            rgba[k * 4 + 1] = g
            rgba[k * 4 + 2] = g
            rgba[k * 4 + 3] = out[k * 2 + 1]
    else:
        for k in range(w * h):
            g = out[k]
            rgba[k * 4] = g
            rgba[k * 4 + 1] = g
            rgba[k * 4 + 2] = g
            rgba[k * 4 + 3] = 255
    return w, h, rgba


def write_png_rgba(path, w, h, buf):
    raw = bytearray()
    stride = w * 4
    prev = bytes(stride)
    for y in range(h):
        line = bytes(buf[y * stride:(y + 1) * stride])
        raw.append(2)
        for i in range(stride):
            raw.append((line[i] - prev[i]) & 255)
        prev = line

    def chunk(tag, data):
        out = struct.pack('>I', len(data)) + tag + data
        out += struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)
        return out

    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as fh:
        fh.write(png)


def write_jpeg(path, w, h, buf, quality=85):
    """把不透明 RGBA 像素经 macOS sips 写成 JPEG（比 PNG 小很多）。"""
    tmp = tempfile.NamedTemporaryFile(suffix='.png', delete=False)
    tmp.close()
    try:
        write_png_rgba(tmp.name, w, h, buf)
        subprocess.run(
            ['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', str(quality), tmp.name, '--out', path],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL
        )
    finally:
        os.unlink(tmp.name)


def solid_canvas(w, h, color):
    """生成不透明纯色画布（RGBA bytearray）。"""
    r, g, b = color[0], color[1], color[2]
    return bytearray(bytes((r, g, b, 255)) * (w * h))


def scale_rgba(w, h, buf, nw, nh):
    """按区域平均缩放（预乘 alpha，避免边缘发黑）。"""
    if nw == w and nh == h:
        return bytearray(buf)
    out = bytearray(nw * nh * 4)
    sx = w / nw
    sy = h / nh
    for y in range(nh):
        y0 = y * sy
        y1 = (y + 1) * sy
        iy0 = int(y0)
        iy1 = min(h, int(y1) + (1 if y1 > int(y1) else 0))
        for x in range(nw):
            x0 = x * sx
            x1 = (x + 1) * sx
            ix0 = int(x0)
            ix1 = min(w, int(x1) + (1 if x1 > int(x1) else 0))
            ra = ga = ba = aa = total = 0.0
            for yy in range(iy0, iy1):
                wy = min(y1, yy + 1) - max(y0, yy)
                if wy <= 0:
                    continue
                base = yy * w * 4
                for xx in range(ix0, ix1):
                    wx = min(x1, xx + 1) - max(x0, xx)
                    if wx <= 0:
                        continue
                    wgt = wx * wy
                    i = base + xx * 4
                    a = buf[i + 3] / 255.0
                    ra += buf[i] * a * wgt
                    ga += buf[i + 1] * a * wgt
                    ba += buf[i + 2] * a * wgt
                    aa += a * wgt
                    total += wgt
            o = (y * nw + x) * 4
            if total > 0 and aa > 0:
                out[o] = min(255, int(round(ra / aa)))
                out[o + 1] = min(255, int(round(ga / aa)))
                out[o + 2] = min(255, int(round(ba / aa)))
                out[o + 3] = min(255, int(round(aa / total * 255)))
    return out


def paste_over(canvas, cw, ch, logo, lw, lh, cx, cy):
    """把带透明通道的 logo 合成到不透明画布中央（cx, cy 为中心点）。"""
    x0 = int(round(cx - lw / 2))
    y0 = int(round(cy - lh / 2))
    for y in range(lh):
        yy = y0 + y
        if yy < 0 or yy >= ch:
            continue
        lrow = y * lw * 4
        crow = yy * cw * 4
        for x in range(lw):
            xx = x0 + x
            if xx < 0 or xx >= cw:
                continue
            li = lrow + x * 4
            a = logo[li + 3] / 255.0
            if a <= 0:
                continue
            ci = crow + xx * 4
            if a >= 1:
                canvas[ci] = logo[li]
                canvas[ci + 1] = logo[li + 1]
                canvas[ci + 2] = logo[li + 2]
            else:
                canvas[ci] = int(round(logo[li] * a + canvas[ci] * (1 - a)))
                canvas[ci + 1] = int(round(logo[li + 1] * a + canvas[ci + 1] * (1 - a)))
                canvas[ci + 2] = int(round(logo[li + 2] * a + canvas[ci + 2] * (1 - a)))
