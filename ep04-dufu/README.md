# 杜甫在长安：被拒绝了十年，怎么不让拒绝定义自己 —— 源代码与使用说明

约 11 分 09 秒的水墨短片，1920×1080，24 fps，共 30 个镜头。**每一帧都是代码画的**：Canvas2D 毛笔引擎负责笔触，WebGL 着色器把它合成到宣纸上。旁白用 MiniMax 语音合成（沉稳中年，109 句），配乐（古琴、箫）和所有音效也都由代码生成。

工程结构、引擎和工具与第三期 `../ep03-huangzhou/` 完全一致，那边 README 里的"常见修改""预览和局部重渲染""已知的坑"在这里同样适用。本文件只写这一期不同的地方。

> **给 AI agent：**先读完本文件和 `../ep03-huangzhou/README.md`，再读库里的 `AGENTS.md`、`TECHNIQUE.md` 和 `styles/ink-wash/STYLE.md`，然后才动代码。改完一定要用 `still.mjs` 渲染几帧，亲眼看过再交付。

---

## 1. 目录结构

```
ep04-dufu/
├── README.md / AGENTS.md / CREDITS / LICENSE-engine-MIT.txt
├── TREATMENT.md         剧本：史实与研究依据、三种结构、分镜表、旁白稿、配乐和声音设计、核对备忘
│                        （剧本写的是 20 个镜头、按 7 分半排；成片按实际旁白时长扩成 30 个镜头、约 11 分钟，以 story.json 为准）
├── build.sh             一条命令从头重建整片（输出 dufu-changan.mp4）
├── lines.json           109 句旁白（由 tools/make_lines.py 生成）
├── voices/              .cache/（MiniMax 原始 mp3，109 句全在）、dur.json（每句实测时长）
├── story.json           ★ 时间线（tools/timeline.py 生成）
├── events.json          声音事件表（由页面导出）
├── index.html / fonts/
├── src/
│   ├── main.js          入口：调度镜头、墨晕转场、字幕、导出声音事件（EV）
│   ├── film.js          ★ 30 个镜头函数（SHOTS）、字幕位置（SUBPOS），以及本期新增的零件：
│   │                      redDoor 朱门、wall 墙、building 殿宇、snow 雪、night 夜与灯光、softWash 柔和的墨晕、person 人群里的小人、horse 马、bird 垂翅的鸟
│   ├── kit.js           零件（与第三期相同）
│   ├── figure.js        人物骨架（与第三期相同；这一期的人物不带竹杖，红葫芦不会出现）
│   └── ink.js / comp.js / land.js   引擎（与第三期相同）
├── tools/
│   ├── make_lines.py    旁白原文 + 读音字典 → lines.json
│   ├── tts_minimax.py   MiniMax 语音合成（与第三期相同，build.sh 用它）
│   ├── estimate_dur.py  没有配音时按第三期语速估算 dur.json（只在写画面、还没配音时用）
│   └── timeline.py      ★ 由旁白时长排出 story.json（SHOTS 列表在这里）
├── music/score.py       原创配乐
├── mix.py               混音（本期新增音效：knock 敲门、hoof 马蹄、letter 信落、keys 钥匙、gate 柴门；环境声：wind 风雪、street 街市、murmur 围观低语、feast 远处宫宴）
└── bilibili/简介.md     标题、简介、章节时间、标签
```

## 2. 重建

环境准备同第三期（Lemo-Opuscar 库 + `setup.sh deps voice music`、ffmpeg 7+、Node 18+、Python 3.10+）。

```sh
cd ep04-dufu
LIB=~/lemo-opuscar PATH=~/ffbin:$PATH sh build.sh
```

109 句配音都在 `voices/.cache` 里，不改旁白就不会调用 MiniMax，也不需要 key。

**分段渲染**（慢机器用）：一次渲染整片要两个多小时（2 核、软件 WebGL）。`main.js` 支持 `?seg=a:b`（整秒），只渲染那一段，最后用 ffmpeg 无损拼接：

```sh
cd $LIB
for s in 0:168 168:336 336:504 504:669; do
  node core/render/video.mjs $P --fps 24 --workers 1 --q seg=$s --out $P/out/seg_${s%%:*}.mp4
done
# 写一个 list.txt（file 'seg_0.mp4' …），然后
ffmpeg -f concat -safe 0 -i $P/out/list.txt -c copy $P/out/video.mp4
```

分段点要在整秒上，镜头时长改了以后最后一段的终点改成 `story.json` 里的 `dur`。拼好之后照 `build.sh` 第 7、8 步做 mux 和字幕。

## 3. 这一期的风格规则

- **唯一的朱红是朱门**：富贵人家的门，出现在 `door`（开场被敲的门）、`rich`（朝扣富儿门）、`lishan`（骊山宫殿）。杜甫身上没有任何红色。字幕行首小方块和"少陵"印是系列规则。
- **"门"是母题**：朱门 → 考场（野无遗贤）→ 富儿门 → 集贤院（开了又关）→ 仓库的门（一把钥匙）→ 自家柴门。每一扇门关上，配乐落一个闷鼓（`score.py` 的 `thud`）。
- **首尾同一个构图**：`mount` 和 `ret` 共用 `taishan()` 图层。开头一个人仰望泰山；结尾路上是 `roadCrowd()` 里的众人，杜甫走在其中，不给特写。
- **谷底的静音**：`gate` 镜头推开柴门 1 秒后，到镜头结束整条总线静音（`main.js` 里的 `silence` 事件），和第三期寒食的静音是同一个手法。
- **不画孩子**：`grief` 只有一大块慢慢晕开的墨和诗句。
- **标志镜头**：`empty`（围观的人三层依次散去，只剩空案）、`many`（从一扇亮着灯的窗拉远到雪原上的众人）。

## 4. 镜头一览（与 timeline.py 的 SHOTS 对应）

| 镜头 | 旁白 | 内容 |
|---|---|---|
| mount | L01–05 | 望岳：一个小人走到山脚，停下仰望；题"会当凌绝顶" |
| door | — | 硬切：一扇朱门，一只手敲三下，不开 |
| title | — | 片名、"少陵"印 |
| scroll | L06–11 | 手卷：洛阳 → 长安城墙城楼 |
| exam | L12–17 | 考场俯拍，考生全部消失，"野无遗贤"大字 |
| wing | L18–21 | 一只鸟飞到高处，翅膀垂下，落下去 |
| attrib | L22–25 | 墨云压在人头上；一道竖线分开"我的 / 不是我的"，右边的墨被拿走 |
| lamp | L26–32 | 灯下投诗："纨绔不饿死""读书破万卷" |
| rich | L33–35 | 朱门开一道缝又合上；傍晚跟在马后面，马蹄扬尘 |
| hall | L36–41 | 集贤院：三层学士围成一堵墙，全片最亮 |
| empty | L42–47 | 同一机位，人一层层散去，只剩空案 |
| study | L48–51 | 一杆秤：一边是他，一边落下一封封回信 |
| poems | L52–54 | 灯下写诗，纸一张张叠起来 |
| market | L55–56 | 集市上卖草药 |
| sick | L57–60 | 卧病旅舍，门外下雨，青苔爬上床脚 |
| rice | L61–62 | 太仓前排队；家人坐车出城 |
| key | L63–67 | 兵器库的门打开，一把钥匙 |
| snow | L68–71 | 风雪夜路，停下来系衣带 |
| lishan | L72–74 | 骊山宫殿的朱门与灯火，路边一团蜷着的人形 |
| gate | L75 | 柴门，推开，静音 |
| grief | L76–79 | 一大块墨晕开 |
| write | L80–84 | 灯下写"生常免租税" |
| many | L85–88 | 从窗拉远到雪原上的众人 |
| lane | L89–95 | 里巷的窗一扇扇亮起来，邻居走出门；"共同人性" |
| war | L96–99 | 远处的烽烟，一个人走远 |
| now / two / keep / msg | L100–106 | 今天：没有回音的信；两栏纸；继续写；给一个人发消息 |
| ret | L107–109 | 回到山前，众人在路上，"少陵"印，淡出 |

## 5. 读音

已在 `make_lines.py` 里加了读音字典的：落了第、会当、一览、杜审言、重新、一技之长、应试、宰相、埋没、垂翅、塞利格曼、尚书左丞、韦济、纨绔、儒冠、朝扣、冷炙、潜、一堵、落笔、中书堂、趋、难熬、兵车行、丽人行、车辚辚、寄食、旅舍、长了、太仓、朝廷、奉先、县尉、河西尉、为折腰、率府、胄曹、参军、看管、华清宫、酒肉臭、咫尺、号咷、饥已卒、为人父、夭折、当兵、隶、戍卒、戍守、澒洞、掇、舍一哀、里巷、呜咽、街坊、看待、颠沛、背着、处境。

配音已用 whisper（small）校对过一遍：109 句里有 46 句被标出差异，逐条看过都是古文同音字（如"野无遗贤"听成"也无遗嫌"、"杜甫"听成"杜福"），没有发现明显读错。机器听古文不可靠，发布前请完整听一遍，重点听 L20"青冥却垂翅"、L34"朝扣富儿门"、L46"往时文彩动人主"、L85"默思失业徒"、L87"澒洞不可掇"。读错了就在 `make_lines.py` 里改读音字典，重新生成那一句。

## 6. 这一期的恢复记录

第四期最早是在一次网页对话里做完的，但当时没有导出，源码丢了，只留下聊天记录。2026-12-10 照聊天记录重建：

- **原样恢复**（聊天记录里有全文）：`TREATMENT.md`、`tools/make_lines.py`、`src/film.js`、`music/score.py`、本 README。
- **按第三期重写**（聊天记录里没有）：`tools/timeline.py`（30 个镜头的时长表）、`src/main.js`（声音事件）、`mix.py`（新音效和环境声）、`tools/estimate_dur.py`、`build.sh`、`AGENTS.md`、`CREDITS`、`bilibili/简介.md`。引擎文件 `ink/comp/land/kit/figure.js` 直接拷自第三期。
- **补上的修改**：聊天记录里的 `film.js` 是改之前的版本，按当时的说明补了两处：泰山、骊山加高（宫殿原来浮在山顶上空）；"归因"镜头的墨云改成柔和的晕染（`softWash`）。另外修了 `door` 镜头里一处 JS 语法错误（`-x ** 2` 要加括号）。
- **配音重新合成**：109 句全部重新生成，实测旁白 8 分 37 秒，成片 11 分 09 秒（原版是 11 分 02 秒，差别来自重写的 `timeline.py` 里镜头首尾的留白）。

## 7. 授权

见 `CREDITS`。引擎代码改自 Lemo-Opuscar（MIT）；字体 OFL；采样 CC0；旁白的使用受 MiniMax 服务条款约束；引用的杜甫诗文均为公有领域。
