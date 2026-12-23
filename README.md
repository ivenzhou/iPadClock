# Clock 日曆鐘

**繁體中文** · [简体中文](README.zh-CN.md) · [English](README.en.md)

**目前可測試網址：** [https://clock-dbbmdvgacbcxdbh5.eastasia-01.azurewebsites.net](https://clock-dbbmdvgacbcxdbh5.eastasia-01.azurewebsites.net)

適合在 iPad、平板或電腦瀏覽器中全螢幕顯示的日曆鐘。按所選位置顯示當地時間、公曆與農曆日期、節假日和調休資訊、月相、太陽軌跡、目前天氣、降雨提示及七天天氣預報。

專案由 HTML、CSS 和 JavaScript 組成，無需建置、安裝 npm 相依套件或設定資料庫。任何可以提供靜態檔案的 Web 伺服器都能執行。

## iPad 全螢幕與語言切換

在 iPad 的 Safari 開啟日曆鐘，點選「分享」→「加入主畫面」。如果看到「作為網頁 App 開啟」，將其開啟。之後從主畫面圖示開啟即可隱藏 Safari 的網址列和分頁列。iPadOS 系統狀態列仍可能顯示。

點選左上角的 **繁 / 簡 / En** 切換語言。網頁會記住目前瀏覽器的選擇。

點選語言右側的 **Theme**，可在預設的「經典深色」與「紙白」之間切換。瀏覽器會記住選擇。

目前下雨時，天氣欄會顯示預計停雨時間。當天顯示時分，未來七天內顯示星期和時分，例如 `週四 14:00`，超過七天顯示月日和時分。

## 本地預覽

在專案根目錄執行以下命令（需要 Python 3）。

```bash
python3 -m http.server 8000
```

開啟 [本地日曆鐘](http://localhost:8000/)。在同一區域網路的 iPad 上，用 Safari 開啟 `http://電腦的區域網路IP:8000/`。按 Ctrl+C 停止服務。

可以在網址末尾添加以下參數預覽效果，刪除參數即可恢復正常顯示。

| 參數 | 用途 |
| --- | --- |
| `?testNight=1` | 預覽夜間效果 |
| `?testNight=1&testMoon=15` | 預覽農曆十五的月相，日期可選 1 至 30 |
| `?testDate=2027-02-06` | 預覽指定日期，沿用所選地點的目前時間 |
| `?testDate=2026-12-31&testTime=23:59:48` | 從指定時間開始走時，測試跨年 |
| `?testSun=sunrise` | 預覽日出動畫 |
| `?testSun=sunset` | 預覽日落動畫 |

## 設置位置

點選右上角地名可切換位置。更改後頁面會自動刷新，時鐘、日期、天氣和日出日落一起切換。

- **自動定位** — 預設在開啟頁面時按瀏覽器的公網 IP 估算城市，結果快取 10 分鐘。VPN、代理和移動網路可能影響精度。查詢失敗時沿用上次自動位置或預設深圳。
- **搜索地址** — 輸入城市、街道或地標，點選搜索，再從候選清單選擇。地圖資料不完整時可改用坐標。
- **GPS 坐標** — 輸入十進制度數，緯度在前，例如 `22.54554, 114.0683`。南緯和西經使用負數，可以自定義顯示名稱。

手動位置保存在目前瀏覽器的 localStorage 中，直到切回自動定位或清除網站資料。自動模式向 IPWhois 查詢，失敗時嘗試 IPinfo。搜索詞提交給 Photon，所選坐標發送至 Open-Meteo 查詢時區和天氣。無需授予瀏覽器 GPS 權限。

## 修改備用城市和時區

編輯 `config.js`，保存後刷新頁面。

```js
const clockConfig = {
  location: '深圳',
  latitude: 22.54554,
  longitude: 114.0683,
  timeZone: 'Asia/Shanghai',
};
```

`location` 只控制城市名稱。更換城市時，請同時修改緯度、經度和時區。時鐘相依套件設備的系統時間，請開啟自動校時。

中國大陸放假和調休安排維護在 `holidays.js`，目前包含 2026 和 2027 年。新增年份時，按現有格式填寫假期起止日期和調休上班日期，月日均使用四位數字，例如 `0101` 表示 1 月 1 日。

## GitHub Actions 自動發布

推送到 `main` 後，[發布工作流](https://github.com/ivenzhou/iPadClock/actions/workflows/main_clock.yml) 會檢查 JavaScript 語法，打包靜態檔案，使用已有的 Azure OIDC 設定登入，並部署到 `Clock` 的 Production 環境。工作流同時設置 PM2 啓動命令，無需執行 npm install。

手動重新發布時，在 GitHub 的 Actions 中選擇 **Deploy Clock to Azure**，點選 **Run workflow** 並選擇 `main`。訪問地址以 Azure 門戶中該應用的預設域名為準，無需添加連接埠。

### 發布版本

左下角顯示 `vA.B.C bD`，以首個提交作為 `v1.0.0 b1`。每個進入 `main` 第一父鏈的提交都會把建置號加一。提交標題用 `feat:` 表示新功能，增加 B 並將 C 歸零。用 `feat!:` 等帶 `!:` 的提交標題或 `BREAKING CHANGE:` 正文標記大版本，增加 A 並將 B、C 歸零。其他提交增加 C。重復部署同一提交保留原版本號。

保持網頁開啟時，鐘面會在所選地點的 00:15 檢查版本。若當時休眠，頁面恢復顯示後會補查。發現新版後自動重新載入，位置設置窗口開啟時會等到關閉再更新。

## 手動部署到 Azure App Service（可選）

如果使用 Azure 門戶中的“Web 應用”，可選擇 Linux 和 Node.js。Node.js 環境自帶的 PM2 負責提供靜態檔案。

1. 創建 Web 應用，發布方式選擇“代碼”，操作系統選擇 Linux，執行時選擇可用的 Node.js LTS 版本。
2. 在專案根目錄執行以下命令生成部署壓縮檔，確保解壓後可以直接看到 `index.html`。

   ```bash
   zip -r ../clock.zip index.html clock.css clock.js language.js location.js config.js holidays.js vendor weather-icons
   ```

3. 使用 Azure CLI 登入並部署。將下面的資源組名和應用名替換為實際值。

   ```bash
   az login
   az webapp deploy --resource-group "資源組名" --name "應用名" --src-path ../clock.zip --type zip
   ```

4. 在 Web 應用的“設定”中找到“啓動命令”，填入以下命令並保存。

   ```bash
   pm2 serve /home/site/wwwroot --no-daemon
   ```

5. 重啓應用，開啟 Azure 門戶“概述”中的預設域名。確認時間正常跳動、農曆日期正確，並檢查天氣圖示及七天預報是否加載。

以上手動打包方式發布基礎靜態網頁。要同時生成版本號和啓用每日版本檢查，請使用 GitHub Actions 發布流程。也可以使用 Azure Static Web Apps 托管靜態檔案。

參考 [Azure Node.js 執行環境](https://learn.microsoft.com/zh-cn/azure/app-service/configure-language-nodejs) 和 [ZIP 部署說明](https://learn.microsoft.com/zh-cn/azure/app-service/deploy-zip)。

## 天氣資料與排查

瀏覽器每 10 分鐘向 [Open-Meteo](https://open-meteo.com/) 請求天氣資料，並嘗試將目前天氣和預報快取在這個瀏覽器的 localStorage 中。

- **時鐘正常，天氣不更新** — 在顯示時鐘的設備上檢查網路及 `api.open-meteo.com` 的可訪問性。請求由瀏覽器直接發出，部署到 Azure 後仍需在實際使用的網路上測試。
- **天氣圖示或農曆功能異常** — 檢查部署壓縮檔是否包含完整的 `weather-icons/` 和 `vendor/lunar-javascript/` 目錄。
- **開啟網站仍顯示 Azure 預設頁面** — 檢查 `/home/site/wwwroot/index.html` 是否存在，確認壓縮包沒有多套一層專案目錄，再查看啓動命令和應用日誌。
