"""四个平台的封面，全部来自同一张片中画面 frame_180.53.jpg（杜甫站在朱门前；still.mjs … 180.53 --q nosub=1）。
python3 cover.py → social/cover_<平台>_<宽>x<高>.jpg
规则：同一张底图按比例裁切，不重画；大字放在上方留白；底部 15% 不放字；右下"少陵"印。"""
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '../fonts/'; INK = (24, 22, 20); GREY = (82, 76, 70); VERM = (178, 42, 30)
MS, WK = 'MaShanZheng-Regular.ttf', 'LXGWWenKai-Regular.ttf'
BIG = '被拒绝了十年'
def font(n, s): return ImageFont.truetype(F + n, s)
def ink(im, xy, text, f, fill=INK, anchor='la'):   # 字下一圈淡淡的湿墨晕，像写在宣纸上
    halo = Image.new('L', im.size, 0); ImageDraw.Draw(halo).text(xy, text, font=f, fill=90, anchor=anchor)
    im.paste(Image.new('RGB', im.size, fill), (0, 0), halo.filter(ImageFilter.GaussianBlur(3)))
    ImageDraw.Draw(im).text(xy, text, font=f, fill=fill, anchor=anchor)
def column(im, x, y, text, f, fill=INK, step=1.05):   # 竖排，x 是列中心
    for i, ch in enumerate(text): ink(im, (x, y + i * f.size * step), ch, f, fill, 'mt')
def seal(im, x, y, S, txt='少陵'):
    d = ImageDraw.Draw(im); d.rectangle([x, y, x + S, y + S], fill=VERM)
    f = font(MS, int(S * .44)); paper = im.getpixel((20, 20))
    for i, ch in enumerate(txt): d.text((x + S / 2, y + S * (.29 + i * .45)), ch, font=f, fill=paper, anchor='mm')
def crop(x0, w, W, H):   # 从底图取 (x0, 0, x0+w, 1080)，缩放到 W×H
    return Image.open('frame_180.53.jpg').convert('RGB').crop((x0, 0, x0 + w, 1080)).resize((W, H), Image.LANCZOS)
def save(im, name):
    im.save(f'social/{name}_{im.width}x{im.height}.jpg', quality=94); print(name, im.size)

# B 站 / 抖音视频封面 16:9：大字横在墙上方，右侧竖写片名和系列
im = crop(0, 1920, 1920, 1080)
ink(im, (900, 175), BIG, font(MS, 190), anchor='mm')
column(im, 1530, 360, '杜甫在长安', font(MS, 96))
column(im, 1420, 370, '古今心事', font(WK, 40), GREY, 1.12)
column(im, 1420, 580, '第四期', font(WK, 40), GREY, 1.12)
seal(im, 1240, 770, 100)
save(im, 'cover_bilibili'); im.save('social/cover_douyin_1920x1080.jpg', quality=94); im.save('social/cover_shipinhao_1920x1080.jpg', quality=94)

# B 站 4:3：去掉左边的墙头，保留人、门和右边的字
im = crop(330, 1440, 1440, 1080)
ink(im, (600, 175), BIG, font(MS, 170), anchor='mm')
column(im, 1200, 360, '杜甫在长安', font(MS, 92))
column(im, 1095, 370, '古今心事', font(WK, 38), GREY, 1.12)
column(im, 1095, 575, '第四期', font(WK, 38), GREY, 1.12)
seal(im, 925, 775, 96)
save(im, 'cover_bilibili')

# 竖版：人和门居中，大字在上方，片名在大字下面
def tall(x0, w, W, H, big, small, by, sy, sx, ss):
    im = crop(x0, w, W, H)
    ink(im, (W // 2, by), BIG, font(MS, big), anchor='mm')
    ink(im, (W // 2, sy), '杜甫在长安 · 古今心事第四期', font(WK, small), GREY, anchor='mm')
    seal(im, sx, int(H * .66), ss)
    return im
save(tall(405, 926, 1080, 1260, 158, 44, 150, 290, 900, 96), 'cover_shipinhao')    # 视频号 6:7
save(tall(440, 810, 1080, 1440, 158, 46, 170, 330, 962, 96), 'cover_xiaohongshu') # 小红书 3:4
im = Image.open('social/cover_xiaohongshu_1080x1440.jpg'); im.save('social/cover_douyin_1080x1440.jpg', quality=94); print('cover_douyin', im.size)
