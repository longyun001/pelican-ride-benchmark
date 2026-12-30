# 鹈鹕骑行 · Pelican Ride

[双屏放映室](https://longyun001.github.io/pelican-ride-benchmark/) · [DS 与 GLM 对比](https://longyun001.github.io/pelican-ride-benchmark/?a=ds&b=glm) · [晴日 SVG](https://longyun001.github.io/pelican-ride-benchmark/?a=day&view=solo)

| 潮汐夜骑 | 月光海岸线 | 晴日骑行 |
| :---: | :---: | :---: |
| [![潮汐夜骑](previews/gpt.jpg)](previews/gpt.jpg) | [![月光海岸线](previews/kimi.jpg)](previews/kimi.jpg) | [![晴日骑行](previews/day.jpg)](previews/day.jpg) |

在 A、B 两个窗口分别选片，或选择要替换的画面后点击缩略图。点击原版可单独操作镜头。分享按钮会保留作品组合和单双屏布局，不保存各自的播放时间及镜头。重播会重新载入，两个画面独立计时。

## [月湾夜行 · 单屏观看](https://longyun001.github.io/pelican-ride-benchmark/?a=moon&view=solo)

[![月湾夜行 · 海岸跟拍](previews/moon.jpg)](https://longyun001.github.io/pelican-ride-benchmark/?a=moon&view=solo)

月光在海面上铺出一条银亮的路，鹈鹕的红围巾在深蓝夜色里格外醒目。车筐里的小鱼探出头来，像是也想吹吹海风。

## 作品索引

| 路径 | 本地标签 | 画面 |
| --- | --- | --- |
| rides/gpt | gpt6.2a | 潮汐夜骑 |
| rides/kimi | kim3.1p | 月光海岸线 |
| rides/ds | ds4.1f | 鹈鹕夜骑 |
| rides/glm | glm5.4 | 夜骑海岸线 |
| rides/g4h | g4h | 夜海骑行，已合并相同副本 |
| rides/wb1 | WorkBuddy 01，模型未知 | Pelican Nocturne |
| rides/wb2 | WorkBuddy 02，模型未知 | 夜骑 · 海线 |
| rides/moon | gpt-6.3astra | 月湾夜行 |
| rides/day | 模型未知，日间特别篇 | SVG 海滨骑行 |

标签来自文件名、快捷方式或作者提供的信息，未独立验证模型身份。生成条件、提示词和耗时未统一记录，因此只做视觉比较，不作模型排名。可以观察车轮与路面是否同步，脚蹼是否跟随踏板，以及转动镜头时灯光、阴影和海面反光的变化。

## 本地运行

在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，浏览器打开 http://127.0.0.1:8000/ 。无需构建。使用支持 WebGL 2 的浏览器，设备负载高时选择单屏。GitHub Pages 从 main 根目录发布。

保留原动画的交互与场景代码，将远程 Three.js 依赖改为站内对应版本，移除外部字体请求。Three.js 及相关组件按 MIT 许可分发，见 lib 各版本的 LICENSE、rides/gpt 和 rides/kimi/vendor 下的 THREE-LICENSE.txt。预览图为各作品在浏览器中的截图。
