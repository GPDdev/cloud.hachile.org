# 云中城 Cloudsdale

<div align="center"><img alt="HTML, CSS and JavaScript" src="https://img.shields.io/badge/site-static-506d89"><img alt="Code license: MIT" src="https://img.shields.io/badge/code-MIT-709b8f"></div>

天蓝晨风（Skyblue Mornbreeze）是一只住在云中城的蓝色小天马。窗前的电子相框显示访客当地的时间，点它就能认识屋主。左墙贴着十五张小马画像，书桌上的信件通往留言区，右侧的场记板打开工作室。

[中文主页](https://cloud.hachile.org/) / [English](https://cloud.hachile.org/en/)

![云中城小屋日景](assets/room-poster.webp)

## 本地预览

用静态文件服务器打开仓库根目录。

```sh
python -m http.server 8000
```

访问 `http://localhost:8000/` 或 `http://localhost:8000/en/`。

- 拖动或用方向键环顾，滚轮、双指捏合或加减键缩放。右下角“如何探索小屋？”里可以复位或关闭视差。
- 点左墙推近镜头，再选一幅画查看。键盘可用方向键选画、Enter 打开、Esc 逐级返回。
- 右上角可选白天、夜晚或自动。自动模式按设备当地时间在 06:00 和 18:00 切换，台灯和壁灯都能单独开关。

经典模式可直接阅读手记。浏览器会记住浏览模式和昼夜选择。若设备无法使用 WebGL，页面会显示小屋静态图，并保留角色、画册、工作室和信箱入口。

## 维护与发布

| 文件 | 用途 |
| --- | --- |
| `tools/build.mjs` | 双语文案、外部链接和页面模板 |
| `index.html`、`en/index.html` | 可直接发布的中文和英文页面 |
| `style.css`、`cloud.js` | 页面样式、场景与手记切换、画册及弹窗 |
| `room/engine.js` | 透视镜头控制、物体点选和物件标签定位 |
| `room/model.js` | 照片墙、镜柜、光束和交互目标 |
| `room/architecture.js` | 建筑、窗景、帷幕、地毯 |
| `room/desk.js` | 书桌、信件、台灯和实时钟表 |
| `room/vendor/` | 随站点分发的 Three.js 及许可证 |
| `assets/` | 云中城窗景、角色画、小屋静态图和可爱标记 |

修改模板后运行以下命令，并将生成的两个 HTML 一起提交。GitHub Pages 从 `main` 的根目录发布，`CNAME` 记录正式域名。

```sh
node tools/build.mjs
node --check cloud.js
node --check room/engine.js
node --check room/model.js
node --check room/desk.js
node --check room/architecture.js
```

画墙用 `assets/prints.webp` 显示预览。只有打开画作时，画册才加载对应的原图或动图。更换画作时，先按上述步骤生成 HTML，再在已安装 `sharp` 的 Node.js 环境中运行 `node tools/build-wall.cjs`，将 15 幅画重新排成 5 列 3 行的预览图。普通静态部署无需安装依赖。

## 素材与许可

角色设定、立绘、Pony Town 像素小马和可爱标记来自站主的 [Pony 主页](https://pony.hachile.org/)，社群身份及兴趣也可参见 [Sky](https://sky.hachile.org/) 与 [Home](https://home.hachile.org/)。窗外的云海全景为本站生成，室内建筑与家具在代码中建模。小屋探索与图文双模式参考了 [Lumaoxuxu](https://cn.lumaoxuxu.com/en/)。

3D 渲染使用随站点一同提供的 [Three.js r160](https://github.com/mrdoob/three.js/tree/r160)，原作者的 MIT 授权见 [Three.js 许可证](room/vendor/LICENSE-three.txt)。

原创网页代码采用 [MIT 许可证](LICENSE)。插画、角色和标记的权利归各自权利人，代码许可证不为这些素材授予再分发许可。
