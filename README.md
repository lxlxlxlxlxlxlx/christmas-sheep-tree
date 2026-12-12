# Flock Noël · 小羊圣诞夜

[打开在线雪景](https://lxlxlxlxlxlxlx.github.io/christmas-sheep-tree/) · [轻量模式](https://lxlxlxlxlxlxlx.github.io/christmas-sheep-tree/?lite)

雪夜山谷里有一棵会发光的圣诞树。小羊有六套造型，卷毛、羊角、表情、帽子和围巾都用 Three.js 在浏览器内实时渲染。点一下小羊，它就会跳起来。

## 怎么玩

- 拖动画面绕树旋转，用滚轮或双指缩放。选「巡游」让镜头掠过羊群，再绕树升高。点「回正」回到初始视角。
- 长按画面或选「绽放」让星光和羊群飞散。想从头组装，在「装扮」里选「重玩五次点亮」。
- 「装扮」可以调节小羊、彩球、粒子和颜色，切换星光漂浮或许愿爱心。点祝福语可改称呼和问候。
- 点右上角音符播放八音盒，也可从「装扮」载入本地音乐。相册支持上传照片和显示冬夜插画，点相框可放大翻转。照片与祝福保存在当前浏览器。

## 手势互动

在 HTTPS 或本机地址上选择「开启手势互动」，再选择「打开摄像头」。手部识别由浏览器本地执行，首次开启才加载模型和运行库。关闭预览、切到后台或离开页面会停止摄像头。

| 动作 | 效果 |
| --- | --- |
| 张开手掌 | 星光与羊群绽放 |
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
- 本地字体使用 [Great Vibes](./public/licenses/GreatVibes.txt) 和 [Cormorant Garamond](./public/licenses/CormorantGaramond.txt)。雪景背景和玩法指南插画为本项目生成，场景中的羊群使用原创程序化模型。
