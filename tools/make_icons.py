"""生成扩展图标：深蓝圆角方块 + 雷达环 + 红黄绿三个点。用法：python3 tools/make_icons.py"""
from PIL import Image, ImageDraw
import math, os

S = 512
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([16, 16, S - 16, S - 16], radius=110, fill=(22, 43, 77, 255))
cx, cy = S // 2, S // 2 + 10
for r, w in ((190, 18), (128, 16), (66, 14)):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(120, 170, 230, 255), width=w)
# 扫描扇区
sweep = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(sweep)
sd.pieslice([cx - 190, cy - 190, cx + 190, cy + 190], start=-95, end=-35, fill=(120, 200, 255, 90))
img = Image.alpha_composite(img, sweep)
d = ImageDraw.Draw(img)
d.line([cx, cy, cx + 190 * math.cos(math.radians(-35)), cy + 190 * math.sin(math.radians(-35))], fill=(170, 220, 255, 255), width=14)
for (ang, rr, col) in ((-60, 150, (239, 68, 68)), (200, 105, (250, 204, 21)), (100, 150, (52, 199, 89))):
    x = cx + rr * math.cos(math.radians(ang)); y = cy + rr * math.sin(math.radians(ang))
    d.ellipse([x - 34, y - 34, x + 34, y + 34], fill=col + (255,), outline=(255, 255, 255, 255), width=8)
os.makedirs('icons', exist_ok=True)
for n in (16, 32, 48, 128):
    img.resize((n, n), Image.LANCZOS).save(f'icons/icon{n}.png')
img.save('docs/icon-512.png')
print('ok')
