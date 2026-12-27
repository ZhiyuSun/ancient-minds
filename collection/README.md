# B 站合集《古今心事》封面

所有画面都取自各期片中（`still.mjs … --q nosub=1`），文字用第四期 `fonts/` 里的马善政和霞鹜文楷。

| 文件 | 说明 |
|---|---|
| `cover_generic_A_road_1920x1080.jpg` | 通用封面 A：一个人走在通向远山的路上（推荐）。不写人名和期数，以后加新的古人不用改 |
| `cover_generic_B_mountain_1920x1080.jpg` | 通用封面 B：一个人在山脚仰望群山 |
| `cover_collection_1920x1080.jpg` | 四条屏版：王阳明、陶渊明、苏轼、杜甫各一条，标人名和期数 |

重新出图：

```sh
python3 cover_generic.py   # 两版通用封面（底图 road.jpg、taishan.jpg）
python3 cover.py           # 四条屏版（底图 ep01_131.jpg … ep04_180.53.jpg、paper.jpg）；加新一期就往 STRIPS 里加一项
```
