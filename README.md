# Flock Noël · 小羊圣诞夜

[打开在线雪景](https://lxlxlxlxlxlxlx.github.io/christmas-sheep-tree/) · [轻量模式](https://lxlxlxlxlxlxlx.github.io/christmas-sheep-tree/?lite)

雪夜山谷里有一棵会发光的圣诞树。树旁的肖恩会奔跑、挥手、飞跃、滑冰、跳舞和敬礼。用鼠标靠近它，它会转过来打招呼。轻点它，它就会跳起来。

## 怎么玩

- 拖动画面绕树旋转，用滚轮或双指缩放。选「巡游」让镜头掠过羊群，再绕树升高。点「回正」回到初始视角。
- 长按画面或选「绽放」放一场彩色烟花，让星光和羊群飞散。想从头组装，在「装扮」里选「重玩五次点亮」。
- 在「装扮」里给羊群选择原味羊毛、圣诞红装、森林精灵、雪花毛衣、莓果耳罩或星夜礼服。选「缤纷混搭」让它们各穿各的，选「自由表演」让它们各自做动作。
- 「装扮」还可以调节小羊、彩球、粒子和颜色，切换星光漂浮或许愿爱心。点祝福语可改称呼和问候。
- 点右上角音符播放八音盒，也可从「装扮」载入本地音乐。

## 肖恩的相册

- 「相册」预置 6 张单人照和 2 张合影。点开看大图，左右滑动或按方向键翻页。单人照下的「穿上同款」会把服装和动作一起应用到羊群。
- 勾选「在树旁展示肖恩的圣诞照」可以挂上 8 个相框。移到相框上放大，点一下翻转收起。通过「管理」移除的默认照片可用「恢复默认照片」找回。
- 也可上传自己的照片。上传的照片和自定义祝福只保存在当前浏览器里。

## 手势互动

在 HTTPS 或本机地址上选择「开启手势互动」，再选择「打开摄像头」。手部识别由浏览器本地执行，首次开启才加载模型和运行库。关闭预览、切到后台或离开页面会停止摄像头。

| 动作 | 效果 |
| --- | --- |
| 竖起拇指 | 每次点赞切换一套服装，放下再举起可继续切换 |
| 张开手掌 | 触发烟花，星光与羊群绽放 |
| 握拳 | 聚回圣诞树 |
| 伸出食指左右移动 | 转动树和羊群 |
| 拇指和食指捏合 | 对准小羊，带它移动，松开就回家 |
| 伸出食指和中指比耶 | 组成跳动的星光爱心，显示你的祝福 |
| 双手分开或靠近 | 拉近或拉远镜头 |

## 本地运行与发布

需要 Node.js 18 或更高版本。运行 `npm ci` 和 `npm run dev`，打开 <http://127.0.0.1:5173/>。开发与构建时，Vite 会从锁定版本的 MediaPipe 包同步 WASM 文件。

运行 `npm run build` 更新 `docs/`，用 `npm run preview` 检查构建结果。GitHub Pages 从 `main` 分支的 `/docs` 目录发布。

## 素材与致谢

- 场景、针叶、彩灯和粒子效果基于 [wdaaaa/aurora-noel](https://github.com/wdaaaa/aurora-noel)，保留原有 [MIT 许可和署名](./LICENSE)。
- 手势使用 [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) 和 [float16 模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)。随站点提供 [Apache 2.0 许可](./public/licenses/Apache-2.0.txt)。
- 本地字体使用 [Great Vibes](./public/licenses/GreatVibes.txt) 和 [Cormorant Garamond](./public/licenses/CormorantGaramond.txt)。雪景背景为本项目生成。
- 羊群依据提供的《小羊肖恩》角色参考图用 Three.js 建模，内置圣诞照由这组模型渲染。该项目为非官方粉丝作品。
