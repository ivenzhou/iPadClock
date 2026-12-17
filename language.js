const clockLocale = (() => {
  try {
    const saved = localStorage.getItem("clock-language");
    if (["zh-Hant", "zh-Hans", "en"].includes(saved)) return saved;
  } catch {}
  return "zh-Hans";
})();

const clockTranslations = {
  "日历钟": ["日曆鐘", "Calendar Clock"],
  "设置位置": ["設置位置", "Set location"],
  "时间与日期": ["時間與日期", "Time and date"],
  "当前天气": ["當前天氣", "Current weather"],
  "正在读取": ["正在讀取", "Loading…"],
  "预计天晴": ["預計天晴", "Rain expected to stop"],
  "未来七天未见停雨": ["未來七天未見停雨", "No break in rain forecast"],
  "预计下雨": ["預计下雨", "Rain forecast"],
  "气温": ["氣温", "Temperature"],
  "今日预报气温": ["今日預報氣温", "Today's temperature range"],
  "最高": ["最高", "High"],
  "最低": ["最低", "Low"],
  "相对湿度": ["相对濕度", "Humidity"],
  "当前紫外线": ["當前紫外线", "Current UV index"],
  "明日预报": ["明日預報", "Tomorrow"],
  "最低／最高气温": ["最低／最高氣温", "Low / High"],
  "平均相对湿度": ["平均相对濕度", "Average humidity"],
  "（建议抽湿）": ["（建議抽濕）", " (Dehumidify)"],
  "（使用润肤露）": ["（使用潤膚露）", " (Use moisturizer)"],
  "明天最高紫外线": ["明天最高紫外线", "Tomorrow's peak UV"],
  "前一天": ["前一天", "Previous day"],
  "后一天": ["後一天", "Next day"],
  "明日穿衣": ["明日穿衣", "Tomorrow’s outfit"],
  "穿衣建议": ["穿衣建議", "Outfit advice"],
  "短袖": ["短袖", "Short sleeves"],
  "长袖": ["長袖", "Long sleeves"],
  "外套": ["外套", "Jacket"],
  "长裤": ["長褲", "Trousers"],
  "秋裤": ["秋褲", "Long johns"],
  "羽绒服": ["羽絨服", "Down jacket"],
  "保暖内衣": ["保暖內衣", "Thermal top"],
  "外出可带伞或穿防水外套。": ["外出可帶傘或穿防水外套。", "Bring an umbrella or wear a waterproof jacket."],
  "今天起七天预报": ["今天起七天預報", "Seven-day forecast"],
  "关闭": ["關閉", "Close"],
  "根据 IP 自动定位": ["根據 IP 自動定位", "Locate by IP"],
  "搜索地址": ["搜索地址", "Search address"],
  "城市、街道或地标": ["城市、街道或地標", "City, street or landmark"],
  "搜索": ["搜索", "Search"],
  "地址搜索由 Photon 提供 · ": ["地址搜索由 Photon 提供 · ", "Address search by Photon · "],
  "© OpenStreetMap 贡献者": ["© OpenStreetMap 貢獻者", "© OpenStreetMap contributors"],
  "GPS 坐标（纬度，经度）": ["GPS 坐標（緯度，經度）", "GPS coordinates (latitude, longitude)"],
  "例如 22.54554, 114.0683": ["例如 22.54554, 114.0683", "e.g. 22.54554, 114.0683"],
  "地点名称（选填）": ["地点名稱（選填）", "Place name (optional)"],
  "地点名称": ["地点名稱", "Place name"],
  "使用坐标": ["使用坐標", "Use coordinates"],
  "手动位置保存在本浏览器。IP 定位由 IPWhois 或 IPinfo 提供，仅精确到城市附近。坐标用于向 Open-Meteo 查询时区和天气。": ["手動位置保存在本瀏覽器。IP 定位由 IPWhois 或 IPinfo 提供，僅精確到城市附近。坐標用于向 Open-Meteo 查詢時區和天氣。", "Manual locations are saved in this browser. IPWhois or IPinfo estimates your city. Open-Meteo uses coordinates to look up the time zone and weather."],
  "新月": ["新月", "New moon"],
  "娥眉月": ["娥眉月", "Waxing crescent"],
  "上弦月": ["上弦月", "First quarter"],
  "盈凸月": ["盈凸月", "Waxing gibbous"],
  "满月": ["滿月", "Full moon"],
  "亏凸月": ["虧凸月", "Waning gibbous"],
  "下弦月": ["下弦月", "Last quarter"],
  "残月": ["殘月", "Waning crescent"],
  "耶稣受难节": ["耶穌受難節", "Good Friday"],
  "复活节": ["復活節", "Easter"],
  "佛诞": ["佛誕", "Buddha’s Birthday"],
  "香港回归纪念日": ["香港回歸紀念日", "HKSAR Establishment Day"],
  "圣诞节": ["聖誕節", "Christmas"],
  "圣诞节后首个周日": ["聖誕節後首個週日", "First Sunday after Christmas"],
  "腊八节": ["臘八節", "Laba Festival"],
  "小年": ["小年", "Little New Year"],
  "除夕": ["除夕", "Lunar New Year’s Eve"],
  "情人节": ["情人節", "Valentine’s Day"],
  "妇女节": ["婦女節", "Women’s Day"],
  "植树节": ["植樹節", "Arbor Day"],
  "愚人节": ["愚人節", "April Fools’ Day"],
  "青年节": ["青年節", "Youth Day"],
  "母亲节": ["母親節", "Mother’s Day"],
  "儿童节": ["兒童節", "Children’s Day"],
  "父亲节": ["父親節", "Father’s Day"],
  "建军节": ["建軍節", "Army Day"],
  "中元节": ["中元節", "Ghost Festival"],
  "教师节": ["教師節", "Teachers’ Day"],
  "万圣节": ["萬聖節", "Halloween"],
  "感恩节": ["感恩節", "Thanksgiving"],
  "平安夜": ["平安夜", "Christmas Eve"],
  "跨年夜": ["跨年夜", "New Year’s Eve"],
  "春节": ["春節", "Spring Festival"],
  "元宵节": ["元宵節", "Lantern Festival"],
  "端午节": ["端午節", "Dragon Boat Festival"],
  "七夕": ["七夕", "Qixi Festival"],
  "中秋节": ["中秋節", "Mid-Autumn Festival"],
  "重阳节": ["重陽節", "Double Ninth Festival"],
  "元旦": ["元旦", "New Year's Day"],
  "清明节": ["清明節", "Qingming Festival"],
  "劳动节": ["勞動節", "Labour Day"],
  "国庆节": ["國慶節", "National Day"],
  "假期": ["假期", "Holiday"],
  "调休上班": ["調休上班", "Make-up workday"],
  "阴天": ["陰天", "Overcast"],
  "有雾": ["有霧", "Fog"],
  "毛毛雨": ["毛毛雨", "Drizzle"],
  "冻雨": ["凍雨", "Freezing rain"],
  "下雨": ["下雨", "Rain"],
  "阵雨": ["陣雨", "Showers"],
  "下雪": ["下雪", "Snow"],
  "雷暴": ["雷暴", "Thunderstorms"],
  "晴朗": ["晴朗", "Clear"],
  "局部多云": ["局部多雲", "Partly cloudy"],
  "天气未明": ["天氣未明", "Unknown weather"],
  "上次数据 ": ["上次數據 ", "Cached · "],
  "数据时间 ": ["數據時間 ", "Updated · "],
  "暂时无法获取": ["暫時無法獲取", "Currently unavailable"],
  "稍后自动重试": ["稍后自動重試", "Retrying shortly"],
  "未来七天暂无雨": ["未来七天暫無雨", "No rain forecast for seven days"],
  "明天": ["明天", "Tomorrow"],
  "日期预览": ["日期預覽", "Date preview"],
  "暂无预报": ["暫無預報", "No forecast"],
  "今天": ["今天", "Today"],
  "当天最大小时降水概率": ["當天最大小時降水概率", "Peak hourly chance of precipitation"],
  "低": ["低", "Low"],
  "中等": ["中等", "Moderate"],
  "高": ["高", "High"],
  "很高": ["很高", "Very high"],
  "极高": ["極高", "Extreme"],
  "降雨": ["降雨", "Rain"],
  "（上次预报）": ["（上次預報）", " (cached)"],
  "手动设置": ["手動設置", "Manual location"],
  "IP 自动定位": ["IP 自動定位", "IP location"],
  "上次定位": ["上次定位", "Last location"],
  "默认位置": ["默認位置", "Default location"],
  "无法保存位置，请允许此网站使用本地存储。": ["無法保存位置，請允许此網站使用本地存储。", "Allow local storage to save this location."],
  "定位中…": ["定位中…", "Locating…"],
  "正在查询 IP 位置…": ["正在查詢 IP 位置…", "Looking up IP location…"],
  "IP 定位失败，请重试或手动设置。": ["IP 定位失敗，請重試或手動設置。", "IP lookup failed. Try again or set a location manually."],
  "（上次）": ["（上次）", " (last known)"],
  "（默认）": ["（默認）", " (default)"],
  "正在确认时区…": ["正在確認時區…", "Looking up time zone…"],
  "无法获取时区，请检查网络及坐标后重试。": ["無法獲取時區，請检查網絡及坐標后重試。", "Time zone lookup failed. Check your connection and coordinates and try again."],
  "请先输入纬度（−90 至 90），再输入经度（−180 至 180）。": ["請先輸入緯度（−90 至 90），再輸入經度（−180 至 180）。", "Enter latitude (−90 to 90), then longitude (−180 to 180)."],
  "正在搜索…": ["正在搜索…", "Searching…"],
  "未找到地址，请换个关键词或输入坐标。": ["未找到地址，請換個關键詞或輸入坐標。", "No matches. Try another search or enter coordinates."],
  "地址搜索失败，请重试或输入坐标。": ["地址搜索失敗，請重試或輸入坐標。", "Search failed. Try again or enter coordinates."],
  "深圳": ["深圳", "Shenzhen"],
  "立春": ["立春", "Start of Spring"],
  "雨水": ["雨水", "Rain Water"],
  "惊蛰": ["驚蟄", "Awakening of Insects"],
  "春分": ["春分", "Spring Equinox"],
  "清明": ["清明", "Qingming Festival"],
  "谷雨": ["穀雨", "Grain Rain"],
  "立夏": ["立夏", "Start of Summer"],
  "小满": ["小滿", "Grain Buds"],
  "芒种": ["芒種", "Grain in Ear"],
  "夏至": ["夏至", "Summer Solstice"],
  "小暑": ["小暑", "Minor Heat"],
  "大暑": ["大暑", "Major Heat"],
  "立秋": ["立秋", "Start of Autumn"],
  "处暑": ["處暑", "End of Heat"],
  "白露": ["白露", "White Dew"],
  "秋分": ["秋分", "Autumn Equinox"],
  "寒露": ["寒露", "Cold Dew"],
  "霜降": ["霜降", "Frost Descent"],
  "立冬": ["立冬", "Start of Winter"],
  "小雪": ["小雪", "Minor Snow"],
  "大雪": ["大雪", "Major Snow"],
  "冬至": ["冬至", "Winter Solstice"],
  "小寒": ["小寒", "Minor Cold"],
  "大寒": ["大寒", "Major Cold"],
};

function translateClock(text) {
  if (clockLocale === "zh-Hans" || !Object.hasOwn(clockTranslations, text)) return text;
  return clockTranslations[text][clockLocale === "en" ? 1 : 0];
}

document.documentElement.lang = clockLocale;
document.title = translateClock(document.title);
for (const label of document.querySelectorAll("[data-clock-text]")) {
  label.textContent = translateClock(label.textContent);
}
for (const element of document.querySelectorAll("[aria-label], [title], [placeholder]")) {
  for (const attribute of ["aria-label", "title", "placeholder"]) {
    if (element.hasAttribute(attribute)) {
      element.setAttribute(attribute, translateClock(element.getAttribute(attribute)));
    }
  }
}
for (const button of document.querySelectorAll("[data-clock-language]")) {
  const language = button.dataset.clockLanguage;
  button.setAttribute("aria-pressed", String(language === clockLocale));
  button.addEventListener("click", () => {
    if (language === clockLocale) return;
    try {
      localStorage.setItem("clock-language", language);
    } catch {
      return;
    }
    window.location.reload();
  });
}
