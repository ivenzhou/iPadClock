# Clock 日历钟

[繁體中文](README.md) · **简体中文** · [English](README.en.md)

**当前可测试网址：** [https://clock-dbbmdvgacbcxdbh5.eastasia-01.azurewebsites.net](https://clock-dbbmdvgacbcxdbh5.eastasia-01.azurewebsites.net)

适合在 iPad、平板或电脑浏览器中全屏显示的日历钟。按所选位置显示当地时间、公历与农历日期、节假日和调休信息、月相、太阳轨迹、当前天气、降雨提示及七天天气预报。

项目由 HTML、CSS 和 JavaScript 组成，无需构建、安装 npm 依赖或配置数据库。任何可以提供静态文件的 Web 服务器都能运行。

## iPad 全屏与语言切换

在 iPad 的 Safari 打开日历钟，点「分享」→「添加到主屏幕」。如果看到「作为网页 App 打开」，将其开启。之后从主屏幕图标打开即可隐藏 Safari 的地址栏和标签页栏。iPadOS 系统状态栏仍可能显示。

点击左上角的 **繁 / 简 / En** 切换语言。网页会记住当前浏览器的选择。

点击语言右侧的 **Theme**，可在默认的“经典深色”和“纸白”之间切换。浏览器会记住选择。

当前下雨时，天气栏会显示预计停雨时间。当天显示时分，未来七天内显示星期和时分，例如 `周四 14:00`，超过七天显示月日和时分。

## 本地预览

在项目根目录运行以下命令（需要 Python 3）。

```bash
python3 -m http.server 8000
```

打开 [本地日历钟](http://localhost:8000/)。在同一局域网的 iPad 上，用 Safari 打开 `http://电脑的局域网IP:8000/`。按 Ctrl+C 停止服务。

可以在网址末尾添加以下参数预览效果，删除参数即可恢复正常显示。

| 参数 | 用途 |
| --- | --- |
| `?testNight=1` | 预览夜间效果 |
| `?testNight=1&testMoon=15` | 预览农历十五的月相，日期可选 1 至 30 |
| `?testDate=2027-02-06` | 预览指定日期，沿用所选地点的当前时间 |
| `?testDate=2026-12-31&testTime=23:59:48` | 从指定时间开始走时，测试跨年 |
| `?testSun=sunrise` | 预览日出动画 |
| `?testSun=sunset` | 预览日落动画 |

## 设置位置

点击右上角地名可切换位置。更改后页面会自动刷新，时钟、日期、天气和日出日落一起切换。

- **自动定位** — 默认在打开页面时按浏览器公网 IP 估算城市，结果缓存 10 分钟。VPN、代理和移动网络可能影响精度。查询失败时沿用上次自动位置或默认深圳。
- **搜索地址** — 输入城市、街道或地标，点击搜索，再从候选列表选择。地图数据不完整时可改用坐标。
- **GPS 坐标** — 输入十进制度数，纬度在前，例如 `22.54554, 114.0683`。南纬和西经使用负数，可以自定义显示名称。

手动位置保存在当前浏览器的 localStorage 中，直到切回自动定位或清除网站数据。自动模式向 IPWhois 查询，失败时尝试 IPinfo。搜索词提交给 Photon，所选坐标发送至 Open-Meteo 查询时区和天气。无需授予浏览器 GPS 权限。

## 修改备用城市和时区

编辑 `config.js`，保存后刷新页面。

```js
const clockConfig = {
  location: '深圳',
  latitude: 22.54554,
  longitude: 114.0683,
  timeZone: 'Asia/Shanghai',
};
```

`location` 只控制城市名称。更换城市时，请同时修改纬度、经度和时区。时钟依赖设备的系统时间，请开启自动校时。

中国大陆放假和调休安排维护在 `holidays.js`，目前包含 2026 和 2027 年。新增年份时，按现有格式填写假期起止日期和调休上班日期，月日均使用四位数字，例如 `0101` 表示 1 月 1 日。

## GitHub Actions 自动发布

推送到 `main` 后，[发布工作流](https://github.com/ivenzhou/iPadClock/actions/workflows/main_clock.yml) 会检查 JavaScript 语法，打包静态文件，使用已有的 Azure OIDC 配置登录，并部署到 `Clock` 的 Production 环境。工作流同时设置 PM2 启动命令，无需执行 npm install。

手动重新发布时，在 GitHub 的 Actions 中选择 **Deploy Clock to Azure**，点击 **Run workflow** 并选择 `main`。访问地址以 Azure 门户中该应用的默认域名为准，无需添加端口号。

### 发布版本

左下角显示 `vA.B.C bD`，以首个提交作为 `v1.0.0 b1`。每个进入 `main` 第一父链的提交都会把构建号加一。提交标题用 `feat:` 表示新功能，增加 B 并将 C 归零。用 `feat!:` 等带 `!:` 的提交标题或 `BREAKING CHANGE:` 正文标记大版本，增加 A 并将 B、C 归零。其他提交增加 C。重复部署同一提交保留原版本号。

保持网页打开时，钟面会在所选地点的 00:15 检查版本。若当时休眠，页面恢复显示后会补查。发现新版后自动重新载入，位置设置窗口打开时会等到关闭再更新。

## 手动部署到 Azure App Service（可选）

如果使用 Azure 门户中的“Web 应用”，可选择 Linux 和 Node.js。Node.js 环境自带的 PM2 负责提供静态文件。

1. 创建 Web 应用，发布方式选择“代码”，操作系统选择 Linux，运行时选择可用的 Node.js LTS 版本。
2. 在项目根目录执行以下命令生成部署包，确保解压后可以直接看到 `index.html`。

   ```bash
   zip -r ../clock.zip index.html clock.css clock.js language.js location.js config.js holidays.js vendor weather-icons
   ```

3. 使用 Azure CLI 登录并部署。将下面的资源组名和应用名替换为实际值。

   ```bash
   az login
   az webapp deploy --resource-group "资源组名" --name "应用名" --src-path ../clock.zip --type zip
   ```

4. 在 Web 应用的“配置”中找到“启动命令”，填入以下命令并保存。

   ```bash
   pm2 serve /home/site/wwwroot --no-daemon
   ```

5. 重启应用，打开 Azure 门户“概述”中的默认域名。确认时间正常跳动、农历日期正确，并检查天气图标及七天预报是否加载。

以上手动打包方式发布基础静态网页。要同时生成版本号和启用每日版本检查，请使用 GitHub Actions 发布流程。也可以使用 Azure Static Web Apps 托管静态文件。

参考 [Azure Node.js 运行环境](https://learn.microsoft.com/zh-cn/azure/app-service/configure-language-nodejs) 和 [ZIP 部署说明](https://learn.microsoft.com/zh-cn/azure/app-service/deploy-zip)。

## 天气数据与排查

浏览器每 10 分钟向 [Open-Meteo](https://open-meteo.com/) 请求天气数据，并尝试将当前天气和预报缓存在本机浏览器的 localStorage 中。

- **时钟正常，天气不更新** — 在显示时钟的设备上检查网络及 `api.open-meteo.com` 的可访问性。请求由浏览器直接发出，部署到 Azure 后仍需在实际使用的网络上测试。
- **天气图标或农历功能异常** — 检查部署包是否包含完整的 `weather-icons/` 和 `vendor/lunar-javascript/` 目录。
- **打开网站仍显示 Azure 默认页面** — 检查 `/home/site/wwwroot/index.html` 是否存在，确认压缩包没有多套一层项目目录，再查看启动命令和应用日志。
