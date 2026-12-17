// 国务院办公厅年度放假调休通知（2026、2027）。
const mainlandHolidays = {
  2026: {
    breaks: [
      ['0101', '0103', '元旦'], ['0215', '0223', '春节'],
      ['0404', '0406', '清明节'], ['0501', '0505', '劳动节'],
      ['0619', '0621', '端午节'], ['0925', '0927', '中秋节'],
      ['1001', '1007', '国庆节'],
    ],
    workdays: ['0104', '0214', '0228', '0509', '0920', '1010'],
  },
  2027: {
    breaks: [
      ['0101', '0103', '元旦'], ['0205', '0213', '春节'],
      ['0403', '0405', '清明节'], ['0501', '0505', '劳动节'],
      ['0609', '0609', '端午节'], ['0915', '0915', '中秋节'],
      ['1001', '1007', '国庆节'],
    ],
    workdays: ['0131', '0214', '0508', '0926', '1009'],
  },
};

// Numeric keys are month * 100 + day. Leap lunar months have negative month numbers.
const solarSprites = {
  101: 'new-year', 214: 'valentine', 308: 'women', 312: 'arbor',
  401: 'fools', 501: 'labour', 504: 'youth', 601: 'children',
  701: 'hong-kong', 801: 'army', 910: 'teacher', 1001: 'national-day',
  1031: 'halloween', 1224: 'christmas-eve', 1225: 'sleigh', 1231: 'countdown',
};
const lunarSprites = {
  101: 'spring', 115: 'lantern', 408: 'buddha', 505: 'dragon-boat',
  707: 'qixi', 715: 'ghost', 815: 'mid-autumn', 909: 'chung-yeung',
  1208: 'laba', 1223: 'little-year', 1224: 'little-year',
};
const festivalSprites = [...new Set([
  ...Object.values(solarSprites), ...Object.values(lunarSprites),
  'eve', 'qingming', 'solstice', 'mother', 'father', 'thanksgiving',
  'good-friday', 'easter', 'boxing', 'tree',
])];

// Gregorian Easter, expressed as days after March 21 (Oudin's algorithm).
function easterOffset(year) {
  const century = Math.floor(year / 100);
  const cycle = year % 19;
  const correction = Math.floor((century - 17) / 25);
  const epact = (century - Math.floor(century / 4) - Math.floor((century - correction) / 3)
    + 19 * cycle + 15) % 30;
  const moon = epact === 29 || (epact === 28 && cycle > 10) ? epact - 1 : epact;
  const weekday = (year + Math.floor(year / 4) + moon + 2 - century + Math.floor(century / 4)) % 7;
  return moon - weekday + 7;
}

function festivalSpritesFor(year, month, day, lunar) {
  const matches = [];
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  const week = Math.ceil(day / 7);
  const lunarKey = lunar && lunar.getMonth() * 100 + lunar.getDay();
  if (lunarKey >= 1229 && lunar.next(1).getMonth() === 1) matches.push('eve');
  if (lunarSprites[lunarKey]) matches.push(lunarSprites[lunarKey]);
  const term = lunar?.getJieQi();
  if (term === '清明') matches.push('qingming');
  if (term === '冬至') matches.push('solstice');
  if (month === 5 && weekday === 0 && week === 2) matches.push('mother');
  if (month === 6 && weekday === 0 && week === 3) matches.push('father');
  if (month === 11 && weekday === 4 && week === 4) matches.push('thanksgiving');
  if (month === 12 && day >= 26 && weekday === 0) matches.push('boxing');
  if (month === 3 || month === 4) {
    const sinceEaster = (date.getTime() - Date.UTC(year, 2, 21)) / 86400000 - easterOffset(year);
    if (sinceEaster === -2) matches.push('good-friday');
    if (sinceEaster === 0) matches.push('easter');
  }
  if (month === 12 && day === 23) matches.push('tree');
  const fixed = solarSprites[month * 100 + day];
  if (fixed) matches.push(fixed);
  return matches;
}

// The tree on December 23 is a decoration, not a calendar observance.
const festivalNames = {
  'new-year': '元旦', spring: '春节', 'good-friday': '耶稣受难节', easter: '复活节',
  qingming: '清明节', labour: '劳动节', buddha: '佛诞', 'dragon-boat': '端午节',
  'hong-kong': '香港回归纪念日', 'mid-autumn': '中秋节', 'national-day': '国庆节',
  'chung-yeung': '重阳节', sleigh: '圣诞节', boxing: '圣诞节后首个周日',
  laba: '腊八节', 'little-year': '小年', eve: '除夕', lantern: '元宵节',
  valentine: '情人节', women: '妇女节', arbor: '植树节', fools: '愚人节',
  youth: '青年节', mother: '母亲节', children: '儿童节', father: '父亲节',
  army: '建军节', qixi: '七夕', ghost: '中元节', teacher: '教师节',
  halloween: '万圣节', thanksgiving: '感恩节', solstice: '冬至',
  'christmas-eve': '平安夜', countdown: '跨年夜',
};
const solemnFestivals = new Set(['清明节', '中元节', '耶稣受难节']);

const solarTermSprites = {
  立春: 'lichun', 雨水: 'yushui', 惊蛰: 'jingzhe', 春分: 'chunfen',
  清明: 'qingming', 谷雨: 'guyu', 立夏: 'lixia', 小满: 'xiaoman',
  芒种: 'mangzhong', 夏至: 'xiazhi', 小暑: 'xiaoshu', 大暑: 'dashu',
  立秋: 'liqiu', 处暑: 'chushu', 白露: 'bailu', 秋分: 'qiufen',
  寒露: 'hanlu', 霜降: 'shuangjiang', 立冬: 'lidong', 小雪: 'xiaoxue',
  大雪: 'daxue', 冬至: 'dongzhi', 小寒: 'xiaohan', 大寒: 'dahan',
};
