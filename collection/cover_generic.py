"""B 站合集《古今心事》通用封面：不写人名、不写期数，以后加新的古人也不用改。
画面取自片中（still.mjs … --q nosub=1）：
  road.jpg     第二期 117.6 s，一个人走在通向远山的路上
  taishan.jpg  第四期 望岳镜头，一个人在山脚仰望
python3 cover_generic.py → cover_generic_A_road_1920x1080.jpg、cover_generic_B_mountain_1920x1080.jpg"""
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '../ep04-dufu/fonts/'; MS, WK = F + 'MaShanZheng-Regular.ttf', F + 'LXGWWenKai-Regular.ttf'
INK = (24, 22, 20); GREY = (88, 82, 76); VERM = (178, 42, 30)
font = ImageFont.truetype
def ink(im, xy, text, f, fill=INK, anchor='la', halo=90):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).text(xy, text, font=f, fill=halo, anchor=anchor)
    im.paste(Image.new('RGB', im.size, fill), (0, 0), m.filter(ImageFilter.GaussianBlur(3)))
    ImageDraw.Draw(im).text(xy, text, font=f, fill=fill, anchor=anchor)
def column(im, x, y, text, f, fill=INK, step=1.04, halo=90):
    for i, ch in enumerate(text): ink(im, (x, y + (i + .5) * f.size * step), ch, f, fill, 'mm', halo)
def seal(im, x, y, S, txt='古今'):
    d = ImageDraw.Draw(im); d.rectangle([x, y, x + S, y + S], fill=VERM)
    f = font(MS, int(S * .44)); paper = im.getpixel((30, 30))
    for i, ch in enumerate(txt): d.text((x + S / 2, y + S * (.29 + i * .45)), ch, font=f, fill=paper, anchor='mm')

# A：路。系列名竖写在左边，小字和印在右边，人走在中间的路上
im = Image.open('road.jpg').convert('RGB')
column(im, 420, 110, '古今心事', font(MS, 200), step=1.0)
column(im, 1560, 150, '古人的低谷', font(WK, 54), GREY, 1.12, 50)
column(im, 1480, 150, '今人的心事', font(WK, 54), GREY, 1.12, 50)
seal(im, 1468, 520, 100)
im.save('cover_generic_A_road_1920x1080.jpg', quality=94); print('A', im.size)

# B：山。系列名横写在天上，人在山脚仰望
im = Image.open('taishan.jpg').convert('RGB')
ink(im, (700, 190), '古今心事', font(MS, 200), anchor='mm')
ink(im, (700, 345), '古人的低谷 · 今人的心事', font(WK, 54), GREY, 'mm', 50)
seal(im, 1190, 120, 100)
im.save('cover_generic_B_mountain_1920x1080.jpg', quality=94); print('B', im.size)
