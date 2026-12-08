# PopCube 记账（PopCubeLedger）

专为 **iPhone 17 / iOS 17+** 设计的撞色方块像素 × 135° 斜向渐变玻璃快速记账 App，支持**侧边操作按钮 + 苹果快捷指令传参**，零服务器纯本地存储，兼容免费个人 Apple ID 自签安装 `.ipa`。

---

## 一、 核心特性

* **撞色像素 × 斜向渐变玻璃 UI**：每条账单明细采用 `135°` 左上浓厚磨砂向右下轻透的玻璃渐变，配合 14pt 像素网格与青柠/朱橙/钴蓝撞色点缀，支持深/浅两种玻璃切换。
* **首页双维度分类筛选**：一键在「按支付平台（微信 / 支付宝 / 美团 / 抖音 / 淘宝 / 京东）」与「按消费分类（餐饮 / 交通 / 购物 / 居家 / 娱乐）」之间切换并过滤流水。
* **快捷指令 + 传参极速记账**：
  * **URL Scheme 传参**（弹出半屏确认窗或静默直存）：`popcube://quick-add?raw=<URL编码文本>`（追加 `&silent=1` 可免确认直接入账）。
  * **原生 AppIntents**：直接在系统「快捷指令」中搜索 `PopCube记账` 的「快速识别并记账」动作。
* **关键词规则引擎 & CSV 导出**：自定义商户关键词自动分类，支持一键导出 CSV 备份（7 天续签前可随时留存备份）。

---

## 二、 在 Windows 上免费云端编译 `.ipa`

本项目已内置 `.github/workflows/build-ipa.yml`（使用 XcodeGen + GitHub Actions `macos-14` 环境）：

1. 在 GitHub 上新建一个仓库，将本文件夹内容推送到 `main` 分支：
   ```powershell
   git init
   git add .
   git commit -m "init PopCubeLedger"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main
   ```
2. 打开 GitHub 仓库的 **Actions** 标签页，等待 `Build Unsigned IPA` 运行完成（约 2~4 分钟）。
3. 点击该次运行记录底部的 **Artifacts → `PopCubeLedger-unsigned-ipa`**，下载解压得到 `PopCubeLedger-unsigned.ipa`。

---

## 三、 Windows 上自签安装到 iPhone 17

1. 在 Windows 安装 **Sideloadly**（或配合手机端 **SideStore** 实现 Wi-Fi 自动续签）。
2. 用数据线将 iPhone 17 连接到 Windows 电脑，在手机上点「信任此电脑」。
3. 打开 Sideloadly，拖入 `PopCubeLedger-unsigned.ipa`，输入你的普通 Apple ID 登录并点击 **Start**。
4. 安装完成后，在 iPhone 打开 **设置 → 通用 → VPN与设备管理**，信任你的 Apple ID 开发者证书（如为 iOS 16+ 首次安装需在 **设置 → 隐私与安全性 → 开发者模式** 开启开发者模式并重启）。
5. 注：免费 Apple ID 签名有效期为 **7 天**，到期前重新点一次续签即可保留数据继续使用。

---

## 四、 配置「侧边操作按钮」1 秒记账

1. 打开 iPhone 自带的 **「快捷指令」** App，右上角点 `+` 新建指令，命名为 `极速记账`。
2. 依次添加以下 3 个动作：
   * ① **截取屏幕**
   * ② **从图像提取文本**（输入选「屏幕截图」）
   * ③ **URL 编码**（输入选「图像中的文本」）
   * ④ **打开 URL**，内容填入：`popcube://quick-add?raw=` 后紧接着插入上一步的「URL编码后的文本」
     *(提示：如果不想弹窗确认、希望直接记账并顶部提示，可在末尾加上 `&silent=1`)*
3. 打开 iPhone **设置 → 操作按钮 → 快捷指令**，选择刚才新建的 `极速记账`。
4. 以后在微信、支付宝、美团、抖音、淘宝、京东付完款，**长按左侧操作按钮**即可完成识别与分类入账！
