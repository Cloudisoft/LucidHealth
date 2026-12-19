"""Cleans the photos taken from the Lucid Health company profile before they go on the web.

- Computer screens that look like patient records are replaced with blank, lit screens.
- A third-party practice logo and a staff name badge are removed by filling them from the
  surrounding wall / clothing, so nothing implies a client relationship or shows a name.

Usage: python3 scripts/clean-photos.py <dir with img-000.jpg … img-003.jpg> <out dir>
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)


def blank_screen(im, quad, top=(236, 241, 246), bottom=(218, 226, 234)):
    """Fill a screen quad with a soft, evenly lit blank display."""
    w, h = im.size
    ys = [p[1] for p in quad]
    y0, y1 = min(ys), max(ys)
    grad = np.zeros((h, w, 3), np.float32)
    t = np.clip((np.arange(h) - y0) / max(1, y1 - y0), 0, 1)[:, None]
    grad[:] = (np.array(top) * (1 - t) + np.array(bottom) * t)[:, None, :]
    # faint diagonal sheen like light on glass
    xx, yy = np.meshgrid(np.arange(w), np.arange(h))
    sheen = np.exp(-(((xx - yy * 0.6) - (quad[0][0] + 120)) / 220.0) ** 2) * 7
    grad += sheen[..., None]
    grad += rng.normal(0, 1.4, grad.shape)
    layer = Image.fromarray(np.clip(grad, 0, 255).astype(np.uint8))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).polygon(quad, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    im.paste(layer, (0, 0), mask)


def fill_from_border(im, box, axis='both', feather=10):
    """Coons-patch style fill: interpolate the region from its border pixels, add grain."""
    x0, y0, x1, y1 = box
    a = np.asarray(im).astype(np.float32)
    left, right = a[y0:y1, x0 - 1], a[y0:y1, x1]
    topr, botr = a[y0 - 1, x0:x1], a[y1, x0:x1]
    H, W = y1 - y0, x1 - x0
    u = np.linspace(0, 1, W)[None, :, None]
    v = np.linspace(0, 1, H)[:, None, None]
    horiz = left[:, None, :] * (1 - u) + right[:, None, :] * u
    vert = topr[None, :, :] * (1 - v) + botr[None, :, :] * v
    fill = horiz if axis == 'x' else vert if axis == 'y' else (horiz + vert) / 2
    fill = fill + rng.normal(0, 1.6, fill.shape)
    patch = Image.fromarray(np.clip(fill, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).rectangle([feather, feather, W - feather, H - feather], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(feather / 2))
    im.paste(patch, (x0, y0), mask)


jobs = {
    'img-000.jpg': ('physician-review', []),
    'img-001.jpg': ('billing-specialist', [
        ('screen', [(641, 229), (1231, 221), (1232, 616), (641, 596)]),
        ('screen', [(1271, 201), (1756, 160), (1759, 697), (1262, 630)]),
    ]),
    'img-002.jpg': ('physical-therapy', []),
    'img-003.jpg': ('front-desk', [
        ('fill', (100, 12, 690, 262), 'both'),
        ('fill', (672, 645, 800, 775), 'x'),
    ]),
}

for f, (name, ops) in jobs.items():
    im = Image.open(os.path.join(src, f)).convert('RGB')
    for op in ops:
        if op[0] == 'screen':
            blank_screen(im, op[1])
        else:
            fill_from_border(im, op[1], op[2])
    im.save(os.path.join(out, name + '.jpg'), quality=95)
    print('cleaned', name)
