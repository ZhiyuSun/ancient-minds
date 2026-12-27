"""B 站合集《古今心事》封面：左边竖写系列名，右边四条屏，每期一条，取自各期片中画面（still.mjs … --q nosub=1）。
python3 cover.py → cover_collection_1920x1080.jpg
  ep01_131.jpg     第一期 王阳明·龙场    飞白劈开黑夜写出"心"
  ep02_334.jpg     第二期 陶渊明·归去来  篱笆和菊花
  ep03_31.jpg      第三期 苏轼·黄州      竹杖上的红葫芦
  ep04_180.53.jpg  第四期 杜甫·长安      朱门前
  paper.jpg        空白宣纸（第四期 title 镜头第一帧）
加新一期：往 STRIPS 里加一项，条屏会自动变窄。"""
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '../ep04-dufu/fonts/'; MS, WK = F + 'MaShanZheng-Regular.ttf', F + 'LXGWWenKai-Regular.ttf'
INK = (24, 22, 20); GREY = (88, 82, 76); VERM = (178, 42, 30)
W, H = 1920, 1080
# (文件, 源图里条屏中心的 x, 标签)
STRIPS = [('ep01_131.jpg', 975, '王阳明'), ('ep02_334.jpg', 1150, '陶渊明'),
          ('ep03_31.jpg', 1010, '苏　轼'), ('ep04_180.53.jpg', 700, '杜　甫')]
font = ImageFont.truetype
def ink(im, xy, text, f, fill=INK, anchor='la', halo=90):   # 字下一圈淡淡的湿墨晕
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).text(xy, text, font=f, fill=halo, anchor=anchor)
    im.paste(Image.new('RGB', im.size, fill), (0, 0), m.filter(ImageFilter.GaussianBlur(3)))
    ImageDraw.Draw(im).text(xy, text, font=f, fill=fill, anchor=anchor)
def column(im, x, y, text, f, fill=INK, step=1.04, halo=90):   # 竖排：每个字按格子中心放，字距均匀
    for i, ch in enumerate(text): ink(im, (x, y + (i + .5) * f.size * step), ch, f, fill, 'mm', halo)
def seal(im, x, y, S, txt):
    d = ImageDraw.Draw(im); d.rectangle([x, y, x + S, y + S], fill=VERM)
    f = font(MS, int(S * .44)); paper = im.getpixel((30, 30))
    for i, ch in enumerate(txt): d.text((x + S / 2, y + S * (.29 + i * .45)), ch, font=f, fill=paper, anchor='mm')

im = Image.open('paper.jpg').convert('RGB').resize((W, H))

# 右边：四条屏，像挂在墙上的立轴，上下各一道细的轴头
x0, x1, top, bot, gap = 640, 1850, 96, 900, 26
n = len(STRIPS); sw = (x1 - x0 - gap * (n - 1)) // n; sh = bot - top
for i, (fn, cx, label) in enumerate(STRIPS):
    src = Image.open(fn).convert('RGB'); cw = round(sw * 1080 / sh)
    strip = src.crop((cx - cw // 2, 0, cx - cw // 2 + cw, 1080)).resize((sw, sh), Image.LANCZOS)
    x = x0 + i * (sw + gap)
    sh_ = Image.new('L', im.size, 0); ImageDraw.Draw(sh_).rectangle([x + 6, top + 8, x + sw + 6, bot + 8], fill=70)
    im.paste(Image.new('RGB', im.size, (60, 52, 44)), (0, 0), sh_.filter(ImageFilter.GaussianBlur(10)))   # 一点投影
    im.paste(strip, (x, top))
    d = ImageDraw.Draw(im); d.rectangle([x, top, x + sw - 1, bot - 1], outline=(70, 62, 54), width=2)
    for y in (top - 14, bot + 4):   # 轴头
        d.rounded_rectangle([x - 10, y, x + sw + 10, y + 10], radius=5, fill=(46, 40, 34))
    ink(im, (x + sw // 2, bot + 62), label, font(MS, 50), anchor='mm', halo=60)
    ink(im, (x + sw // 2, bot + 112), f'第{"一二三四五六七八九十"[i]}期', font(WK, 30), GREY, 'mm', 40)

# 左边：系列名竖写，旁边一行小字和印
column(im, 400, 80, '古今心事', font(MS, 210), step=1.0)
column(im, 230, 130, '古人的低谷', font(WK, 50), GREY, 1.12, 50)
column(im, 160, 130, '今人的心事', font(WK, 50), GREY, 1.12, 50)
seal(im, 143, 470, 104, '古今')
im.save('cover_collection_1920x1080.jpg', quality=94); print(im.size)
