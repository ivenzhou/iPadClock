# Calendar Clock

[繁體中文](README.md) · [简体中文](README.zh-CN.md) · **English**

**Current test URL:** [https://clock-dbbmdvgacbcxdbh5.eastasia-01.azurewebsites.net](https://clock-dbbmdvgacbcxdbh5.eastasia-01.azurewebsites.net)

Calendar Clock is a browser-based clock for iPad, tablets, and computers. It shows the local time for the selected location, Gregorian and Chinese lunar dates, mainland Chinese holidays and make-up workdays, the moon phase, the sun's path, current weather, and a seven-day forecast.

The project uses HTML, CSS, and JavaScript. It runs on any static web server and requires no build step, npm dependencies, or database.

## Full-screen display on iPad and language selection

Open the clock in Safari and tap **Share → Add to Home Screen**. If **Open as Web App** appears, turn it on. Launch the clock from the new Home Screen icon to hide Safari's address and tab bars. The iPadOS status bar may still appear.

Select **繁 / 简 / En** in the top-left corner to switch languages. The browser remembers your choice.

Use **Theme** beside the language buttons to switch between Classic Dark (default) and Paper White. The browser remembers your choice.

When it is raining, the weather panel shows when rain is expected to stop. Times later today display as `14:00`, dates within the next seven days as `Thu 14:00`, and dates beyond seven days as month and day followed by the time.

## Local preview

From the project root, run the following command with Python 3 installed.

```bash
python3 -m http.server 8000
```

Open [the local clock](http://localhost:8000/). On an iPad connected to the same network, open `http://<computer-LAN-IP>:8000/` in Safari. Press Ctrl+C to stop the server.

Add one of these query strings to preview an effect. Remove it to restore the normal display.

| Query string | Preview |
| --- | --- |
| `?testNight=1` | Night mode |
| `?testNight=1&testMoon=15` | Moon phase for lunar day 15. Valid days run from 1 to 30 |
| `?testDate=2027-02-06` | Preview a date at the current local time of the selected location |
| `?testDate=2026-12-31&testTime=23:59:48` | Start at a specific local time to test the New Year countdown |
| `?testSun=sunrise` | Sunrise animation |
| `?testSun=sunset` | Sunset animation |

## Set your location

Select the place name in the top-right corner. The page reloads after you change the location, updating the time, dates, weather, sunrise, and sunset.

- **IP location** estimates the city from the browser's public IP and caches the result for 10 minutes. A VPN, proxy, or mobile network can affect accuracy. If the lookup fails, the clock uses the last automatic location or falls back to Shenzhen.
- **Address search** accepts a city, street, or landmark. Choose a result or enter coordinates if the address is missing.
- **GPS coordinates** use decimal degrees with latitude first, for example `22.54554, 114.0683`. Use negative numbers for south and west. You can enter a custom place name.

Manual locations stay in localStorage until you switch back to automatic location or clear the site's data. Automatic lookup uses IPWhois with IPinfo as a fallback. Photon receives address queries, and Open-Meteo uses the selected coordinates to look up the time zone and weather. The clock does not request device GPS permissions.

## Edit the fallback location and holiday calendar

Edit `config.js`, then reload the page.

```js
const clockConfig = {
  location: '深圳',
  latitude: 22.54554,
  longitude: 114.0683,
  timeZone: 'Asia/Shanghai',
};
```

`location` sets the display name. When changing cities, update latitude, longitude, and time zone together. The clock uses the device's system time.

`holidays.js` contains the mainland Chinese holiday and make-up workday schedules for 2026 and 2027. Follow the existing format when adding years. Use four digits for month and day, such as `0101` for January 1.

## Automatic deployment with GitHub Actions

A push to `main` checks JavaScript syntax, packages the static files, signs in with Azure OIDC, and deploys to the Production environment of the `Clock` Azure Web App. The workflow also configures the PM2 startup command. [Deployment workflow](https://github.com/ivenzhou/iPadClock/actions/workflows/main_clock.yml)

To redeploy manually, open **Deploy Clock to Azure** in GitHub Actions, select **Run workflow**, and select `main`. Use the default hostname shown in the Azure portal without a port number.

### Release versions

The footer displays `vA.B.C bD`, starting with `v1.0.0 b1` at the first commit. Every commit in the first-parent history of `main` increments the build number. A `feat:` commit increments B and resets C. A breaking change marked by a subject such as `feat!:` or a `BREAKING CHANGE:` entry in the commit body increments A and resets B and C. Other commits increment C. Redeploying the same commit preserves its version.

An open clock checks for updates at 00:15 in the selected location's time zone. If it was suspended, it checks when the page becomes visible again. The page reloads automatically when a new version is available and waits for the location dialog to close if it is open.

## Manual Azure App Service deployment

1. Create a Linux Web App using **Code** and a Node.js LTS runtime.
2. From the project root, create a ZIP with `index.html` at the top level.

   ```bash
   zip -r ../clock.zip index.html clock.css clock.js language.js location.js config.js holidays.js vendor weather-icons
   ```

3. Sign in with Azure CLI and replace the example resource group and app names.

   ```bash
   az login
   az webapp deploy --resource-group "RESOURCE_GROUP" --name "APP_NAME" --src-path ../clock.zip --type zip
   ```

4. Set the Web App's startup command.

   ```bash
   pm2 serve /home/site/wwwroot --no-daemon
   ```

5. Restart the app and use the default hostname in the Azure portal to check the clock, lunar date, weather icons, and seven-day forecast.

This ZIP serves the base static site. Use GitHub Actions to generate release metadata and enable daily version checks. Azure Static Web Apps can also host the static files. [Azure Node.js runtime](https://learn.microsoft.com/en-us/azure/app-service/configure-language-nodejs) · [Azure ZIP deployment](https://learn.microsoft.com/en-us/azure/app-service/deploy-zip)

## Weather and troubleshooting

The browser requests weather data every 10 minutes and attempts to cache current conditions and forecasts in localStorage. [Open-Meteo](https://open-meteo.com/)

- If the clock runs but weather stops updating, check whether the display device can reach `api.open-meteo.com` on its network.
- If weather icons or the lunar calendar are missing, check that the ZIP includes `weather-icons/` and `vendor/lunar-javascript/`.
- If the Azure default page still appears, check that `/home/site/wwwroot/index.html` exists at the top level and review the startup command and application logs.
