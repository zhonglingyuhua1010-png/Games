# Vice-Dale County Classic

一个以简体中文界面呈现的浏览器 3D 街区探索原型。使用原创程序化场景，不包含从 Rockstar Games 游戏提取的模型、纹理、地图或音频。

> **地图说明：** 当前街区是原创的控制与美术测试布局，并非《GTA 6》地图的复刻，也不代表对 Vice-Dale County 地理布局的准确还原。项目名称和视觉方向仅用于说明个人学习原型的灵感。`src/world/region01.js` 中的道路和建筑坐标可手动编辑；确认地图参考后再逐段描绘。

## 在电脑上运行

项目是静态网页，不需要安装构建工具或数据库。ES 模块不能通过直接双击 `index.html` 稳定运行，请在项目根目录启动一个静态文件服务器：

```bash
python3 -m http.server 8000
```

然后用浏览器打开 <http://localhost:8000>。游戏从 jsDelivr 加载 Three.js，因此游玩时需要联网。

## 操作

- **W / A / S / D**：相对镜头方向移动
- **Shift**：奔跑
- **Space**：跳跃
- **鼠标**：旋转第三人称视角（开始后点击游戏画面锁定鼠标）
- **Esc**：暂停或继续

设置菜单可调整鼠标灵敏度和跟随镜头距离。`region01` 是当前美术样板：使用程序生成的低分辨率灰泥、柏油、混凝土和地表纹理，搭配复古店面、阳台、棕榈与暖色日光；没有引入外部受版权保护素材。测试街区包含道路、建筑、行道棕榈、碰撞和小地图；车辆、完整地图流式加载等尚未实现。

美术样板包含独立 UV 贴图 GLB：酒店、平房住宅、商铺、棕榈树、行人、路灯、人行道和路缘石位于 `assets/models/`；共享低分辨率贴图位于 `assets/textures/`。可用 `python3 tools/build_art_assets.py` 从原创生成脚本重建。模型加载失败时会保留场景/人物备用模型。Three.js 与同版本 GLTFLoader 由 CDN 加载，因此发布与试玩需要网络连接。

独立美术效果预览位于 `tests/art-preview.html`。它包含另一组未接入正式游戏世界的原创人物、酒店、住宅、商铺、道路与棕榈模型，可在 <http://localhost:8000/tests/art-preview.html> 中拖拽、滚轮缩放并切换视角。运行 `python3 tools/build_art_sample.py` 可重建 `assets/art-sample/` 下的独立 GLB 与 512×512 PNG 图集；这些文件不会替换正式地图坐标或人物控制系统。

## 文件结构

```text
index.html
styles.css
assets/
  models/
    curb.glb
    hotel.glb
    house.glb
    palm.glb
    player.glb
    shop.glb
    sidewalk.glb
    streetlight.glb
  textures/
    character_uv_atlas.png
    coastal_uv_atlas.png
    road_surface.png
src/
  assets/modelLoader.js
  main.js
  game/Game.js
  world/createWorld.js
  world/region01.js
  player/PlayerController.js
  camera/FollowCamera.js
  ui/HUD.js
tools/build_art_assets.py
```

场景、玩家控制、镜头和界面分别放在独立模块中，便于继续替换或扩展。

若要重建 Vice-Dale County 的真实布局，请提供可辨认方向与道路/海岸线的地图截图（最好有完整郡区图和目标街区近景），并标出北向、地名以及希望优先重建的区域。没有这些参考资料时，项目不会猜测或声称地图准确。

## 发布到 GitHub Pages

1. 将仓库中的更改提交并推送到 GitHub。
2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment** 选择 **Deploy from a branch**。
4. 选择 `main` 分支和 `/ (root)` 文件夹，然后点击 **Save**。
5. 等待 Pages 部署完成后，使用页面显示的网址访问。

本项目使用相对路径，支持从 GitHub Pages 的项目子路径发布。Three.js 由 CDN 提供；若需要完全离线发布，可在后续将合法获取的 Three.js 发行文件加入项目并调整模块导入。
