/* ==========================================================================
   ӘДЕБТІЛ АДВЕНТ-КҮНТІЗБЕСІ — Google кестесінің скрипті
   --------------------------------------------------------------------------
   Бұл скрипт кесте мен сайтты байланыстырады:
     • «Материалдар» парағы  → сайттағы терезелердің материалдары
     • «Хаттар» парағы       ← оқушылардың Аяз Атаға жазған хаттары
     • «Кірулер» парағы      ← сайтқа кірулер (аты жазылмайды)
     • «Статистика» парағы   — қанша оқушы кіргенінің қорытындысы
     • «Тілектер» парағы     ← «Тілектер аспанына» жазылған тілектер.
                               «Көрсету» ұяшығына ✓ қойылған тілек қана сайтта шығады.

   Кодты жаңартқанда: Deploy → Manage deployments → ✏️ → Version: New version → Deploy
   (сайттағы сілтеме өзгермейді).

   Орнату (бір рет):
     1. Кестеде: Кеңейтімдер (Extensions) → Apps Script.
     2. Ондағы бар кодты өшіріп, осы файлдың бәрін қойыңыз → Сақтау (💾).
     3. Жоғарыдан «setup» функциясын таңдап → Іске қосу (Run) → рұқсат беріңіз.
     4. Deploy → New deployment → түрі: Web app
          Execute as: Me (Мен)      Who has access: Anyone (Кез келген адам)
        → Deploy → шыққан Web app URL-ді көшіріп алыңыз.
   ========================================================================== */

var SHEET_MATERIALS = "Материалдар";
var SHEET_LETTERS = "Хаттар";
var SHEET_VISITS = "Кірулер";
var SHEET_STATS = "Статистика";
var SHEET_WISHES = "Тілектер";

var WISH_HEADERS = ["Уақыт", "Аты-жөні", "Ағымы", "Куратор", "Тілек", "Көрсету"];
var STREAMS = ["01", "11", "21", "31", "41", "51"];

var MATERIAL_HEADERS = ["Күн (1–31)", "Күн тақырыбы", "Күн мәтіні", "Түрі", "Материал атауы", "Сілтеме", "Қосымша жазба"];
var TYPE_CHOICES = ["тест", "pdf", "гайд", "бейне", "сілтеме"];
var TYPE_MAP = {
  "тест": "test", "test": "test", "куиз": "test", "quiz": "test",
  "pdf": "pdf", "пдф": "pdf",
  "гайд": "guide", "guide": "guide", "нұсқаулық": "guide",
  "бейне": "video", "видео": "video", "video": "video",
  "сілтеме": "link", "link": "link"
};

/* Сайттағы бұрынғы материалдар (setup кезінде кестеге бір рет жазылады) */
var INITIAL_ROWS = [
  [1,"Желтоқсан басталды!","Адвент-күнтізбеге қош келдің! Әр күні осы үйдің бір терезесі ашылып, ішінен жаңа сыйлық табасың.","pdf","Кәсіби сөз тақырыбына чек-лист","files/day01_compressed.pdf","Сәттілік, жас түлек!"],
  [2,"Ойды жаттықтырайық","Бүгін кешегі чек-лист бойынша тест орындаймыз.","тест","Чек-лист бойынша тест","https://docs.google.com/forms/d/e/1FAIpQLSfBWr8D_7jblLKMZTONv4n9207XPc971sF5USqZls3ACCwDAQ/viewform","Сәттілік, жас түлек!"],
  [3,"Жаңа күн - жаңа мүмкіндік","Жаңа күннің сыйлығы төменде","pdf","Көнерген сөз тақырыбына чек-лист","files/day2.pdf","Сәттілік, жас түлек!"],
  [4,"Күннің кезекті сыйы","Бүгін кешегі чек-лист бойынша тест орындаймыз.","тест","Чек-лист бойынша тест","https://docs.google.com/forms/d/e/1FAIpQLScG2T9N1EBKpZ7uFzEnYv9gz-Jffyirci6zKTW6Io6O6-qeOA/viewform","Сәттілік, жас түлек!"],
  [5,"Жаңа жылға сәл қалды","Жаңа күннің сыйлығы төменде","pdf","Жаңа сөз тақырыбына чек-лист","files/day3.pdf","Сәттілік, жас түлек!"],
  [6,"Жаңа күннің кезекті сыйы","Бүгін кешегі чек-лист бойынша тест орындаймыз.","тест","Чек-лист бойынша тест","https://docs.google.com/forms/d/e/1FAIpQLSckNmhllXPn8jWG5tEdIYwCnoiqGl8IJL6pi1dXgmuXXGZIuw/viewform","Сәттілік, жас түлек!"],
  [7,"Келесі күнге қош келдің!","Жаңа күннің сыйлығы төменде","pdf","ӘДЕБТІЛ нұсқа талдау жинағы","files/day4.pdf","Сәттілік, жас түлек!"],
  [8,"Кезекті күннің кезекті сыйы","Бүгін фонетика тарауы бойынша куиз ойнаймыз.","тест","Фонетика тарауы бойынша куиз","https://wayground.com/join?gc=34197374","Сәттілік, жас түлек!"],
  [9,"Бүгінгі күнге арналған сый","Жаңа күннің сыйлығы төменде","тест","А деңгейлі сұрақтардан құралған тест","https://forms.gle/aYwc9Z9tGur3c2my7","Сәттілік, жас түлек!"],
  [10,"Жаңа күнге қош келдің!","ҰБТ алдында қорқынышыңды бірге басайық","pdf","ӘДЕБТІЛ МҰҒАЛІМДЕРІНЕН ҚОЛДАУ РАДИОСЫ","files/ҚОЛДАУ РАДИОСЫ.pdf","Сәттілік, жас түлек!"],
  [11,"Бүгінгі күннің ерекше сыйы","Бүгін сабаққа емес, өзіңе арналған сый","бейне","Абдрашит Түлкібайдың сенімнің күші атты мотивациялық видеосы","https://youtu.be/Dmg-OwZVznw?si=iGEJO85FovUwMVpe","Сәттілік, жас түлек!"],
  [12,"Кезекті сыйлығың дайын","Жаңа күннің сыйлығы төменде","тест","Лексика тарауы бойынша куиз","https://wayground.com/join?gc=28954494","Сәттілік, жас түлек!"],
  [13,"Жаңа күнге жаңа сый","Бүгін Лексика тарауына қосымша үй жұмысын орындайық","pdf","Лексика қосымша үй жұмысы","files/лекс.pdf","Сәттілік, жас түлек!"],
  [14,"Жаңа күн - болашаққа қадам","Кешегі қосымша үй жұмысының қатемен жұмысын қарап, бірге қателерді бекітейік","бейне","Лексика қосымша ҮЖ қатемен жұмысы","https://kinescope.io/93qAnx9RYBJppcw9Zsvf5y","Сәттілік, жас түлек!"],
  [15,"Кезекті сыйлығың дайын","Бүгін Етістік тақырыбына қосымша үй жұмысын орындайық","pdf","Етістік қосымша үй жұмысы","files/етісүж.pdf","Сәттілік, жас түлек!"],
  [16,"Мерекемен қатар келген сый","Бүгін - еліміз үшін өте қасиетті күн. Ата-бабамыздың маңдай тегімен келген қасиетті тәуелсіздік күні құтты болсын! Осындай ерекше күннің сыйы - Етістік тақырыбының қосымша үй жұмысына қатемен жұмыс","pdf","Етістік қосымша ҮЖ қатемен жұмысы","files/етісқж.pdf","Сәттілік, жас түлек!"],
  [17,"Кезекті сыйлығың дайын","Бүгін Құрмалас сөйлем тақырыбына қосымша үй жұмысын орындайық","pdf","Құрмалас сөйлем қосымша үй жұмысы","files/құрмүж.pdf","Сәттілік, жас түлек!"],
  [18,"Кезекті күннің әсем сыйы","Кешегі қосымша үй жұмысының қатемен жұмысын қарап, бірге қателерді бекітейік","бейне","Құрмалас қосымша ҮЖ қатемен жұмысы","https://kinescope.io/o7qnxJZdHKMB8cQp3VHjKY","Сәттілік, жас түлек!"],
  [31,"Жаңа жыл кеші","Жылдың соңғы сыйлығы — үйдің есігі ашылды!","","","",""]
];

/* ---------- Сайт материалдарды сұрайды ---------- */
function doGet() {
  var cache = CacheService.getScriptCache();
  var body = cache.get("days");
  if (!body) {
    body = JSON.stringify({ ok: true, days: readMaterials_(), wishes: readWishes_() });
    try { cache.put("days", body, 60); } catch (err) { /* тым үлкен болса — кэшсіз */ }
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function readMaterials_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_MATERIALS);
  if (!sh) return {};
  var rows = sh.getDataRange().getDisplayValues();
  var days = {};
  for (var r = 1; r < rows.length; r++) {
    var row = rows[r].map(function (v) { return String(v).trim(); });
    var day = parseInt(row[0], 10);
    if (!(day >= 1 && day <= 31)) continue;
    var d = days[day] || (days[day] = { title: "", text: "", items: [] });
    if (!d.title && row[1]) d.title = row[1];
    if (!d.text && row[2]) d.text = row[2];
    if (row[4] || row[5]) {
      d.items.push({
        type: TYPE_MAP[row[3].toLowerCase()] || "link",
        label: row[4],
        url: row[5],
        note: row[6] || ""
      });
    }
  }
  return days;
}

/* Ұстаз «Көрсету» белгісін қойған тілектер ғана (соңғы 300) */
function readWishes_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_WISHES);
  if (!sh) return [];
  var last = nextWishRow_(sh) - 1;
  if (last < 2) return [];
  var rows = sh.getRange(2, 1, last - 1, WISH_HEADERS.length).getDisplayValues();
  var marks = sh.getRange(2, 6, last - 1, 1).getValues(); // тіл баптауына тәуелсіз ✓ тексеру
  var list = [];
  for (var r = rows.length - 1; r >= 0 && list.length < 300; r--) {
    var row = rows[r].map(function (v) { return String(v).trim(); });
    if (marks[r][0] !== true || !row[4]) continue;
    list.push({ name: row[1], stream: (/^\d$/.test(row[2]) ? "0" : "") + row[2].replace(/^'/, ""), curator: row[3], text: row[4] });
  }
  return list;
}

/* ---------- Сайт хат, тілек немесе кіру туралы хабар жібереді ---------- */
function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false });
  }
  var ss = SpreadsheetApp.getActive();
  var now = new Date();

  if (data.type === "letter") {
    var text = clean_(data.text, 800);
    if (!text) return json_({ ok: false });
    getSheet_(SHEET_LETTERS, ["Уақыт", "Оқушы аты", "Хат"]).appendRow([now, clean_(data.name, 40), text]);
    return json_({ ok: true });
  }

  if (data.type === "wish") {
    var wName = clean_(data.name, 60);
    var wStream = String(data.stream || "").trim();
    var wCurator = clean_(data.curator, 60);
    var wText = clean_(data.text, 300);
    if (!wName || !wCurator || !wText || STREAMS.indexOf(wStream) === -1) return json_({ ok: false });
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var ws = getSheet_(SHEET_WISHES, WISH_HEADERS);
      var row = nextWishRow_(ws);
      if (row > ws.getMaxRows()) ws.insertRowsAfter(ws.getMaxRows(), 200);
      ws.getRange(row, 3).setNumberFormat("@"); // «01» ағымы 1 болып кетпес үшін
      ws.getRange(row, 1, 1, WISH_HEADERS.length).setValues([[now, wName, wStream, wCurator, wText, false]]);
      ws.getRange(row, 6).setDataValidation(CHECKBOX_RULE_());
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  }

  if (data.type === "visit") {
    var day = Utilities.formatDate(now, ss.getSpreadsheetTimeZone(), "yyyy-MM-dd");
    getSheet_(SHEET_VISITS, ["Уақыт", "Күн", "Құрылғы (аты жоқ)"]).appendRow([now, day, clean_(data.device, 40)]);
    return json_({ ok: true });
  }

  return json_({ ok: false });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* Мәтінді қысқартып, формула ретінде оқылмайтындай етеміз */
function clean_(value, max) {
  var s = String(value == null ? "" : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function getSheet_(name, headers) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#fde7c4");
    sh.setFrozenRows(1);
    if (name === SHEET_VISITS) sh.getRange("B:B").setNumberFormat("@");
    if (name === SHEET_WISHES) prepareWishes_(sh);
  }
  return sh;
}

function CHECKBOX_RULE_() {
  return SpreadsheetApp.newDataValidation().requireCheckbox().build();
}

/* Тілектер парағындағы алғашқы бос жол (✓ ұяшықтарын есептемей, A бағаны бойынша) */
function nextWishRow_(sh) {
  var vals = sh.getRange(1, 1, sh.getMaxRows(), 1).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (vals[i][0] !== "" && vals[i][0] !== null) return i + 2;
  }
  return 2;
}

/* Тілектерді 2-жолдан бастап ретімен жинайды, ағымды «01» түріне келтіреді */
function tidyWishes_(sh) {
  var max = sh.getMaxRows();
  if (max < 2) return;
  var range = sh.getRange(2, 1, max - 1, WISH_HEADERS.length);
  var rows = range.getValues().filter(function (r) {
    return String(r[1]).trim() !== "" || String(r[4]).trim() !== "";
  });
  range.clearContent();
  sh.getRange(2, 3, max - 1, 1).setNumberFormat("@");
  if (rows.length) {
    rows = rows.map(function (r) {
      var st = String(r[2]).replace(/^'/, "").trim();
      if (/^\d$/.test(st)) st = "0" + st;
      return [r[0], r[1], st, r[3], r[4], r[5] === true];
    });
    sh.getRange(2, 1, rows.length, WISH_HEADERS.length).setValues(rows);
  }
  sh.getRange(2, 6, max - 1, 1).setDataValidation(CHECKBOX_RULE_());
}

function prepareWishes_(sh) {
  // Ұяшыққа мән жазбай, тек ✓ белгісінің ережесін қоямыз
  sh.getRange(2, 6, sh.getMaxRows() - 1, 1).setDataValidation(CHECKBOX_RULE_());
  sh.setColumnWidth(1, 140);
  sh.setColumnWidth(2, 200);
  sh.setColumnWidth(3, 70);
  sh.setColumnWidth(4, 170);
  sh.setColumnWidth(5, 420);
  sh.setColumnWidth(6, 80);
  sh.getRange("E:E").setWrap(true);
  sh.getRange("F1").setNote("✓ қойылған тілек сайттағы «Тілектер аспанында» шығады (1 минут ішінде).");
}

/* ---------- Бір рет іске қосылады: парақтарды дайындайды ---------- */
function setup() {
  var ss = SpreadsheetApp.getActive();

  var m = getSheet_(SHEET_MATERIALS, MATERIAL_HEADERS);
  if (m.getLastRow() < 2 && INITIAL_ROWS.length) {
    m.getRange(2, 1, INITIAL_ROWS.length, MATERIAL_HEADERS.length).setValues(INITIAL_ROWS);
  }
  m.getRange("D2:D").setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(TYPE_CHOICES, true).setAllowInvalid(true).build()
  );
  m.setColumnWidth(1, 90);
  m.setColumnWidths(2, 2, 240);
  m.setColumnWidth(4, 90);
  m.setColumnWidths(5, 2, 320);
  m.setColumnWidth(7, 200);
  m.getRange("A:G").setVerticalAlignment("top").setWrap(true);

  var l = getSheet_(SHEET_LETTERS, ["Уақыт", "Оқушы аты", "Хат"]);
  l.setColumnWidth(1, 150);
  l.setColumnWidth(2, 160);
  l.setColumnWidth(3, 520);
  l.getRange("C:C").setWrap(true);

  getSheet_(SHEET_VISITS, ["Уақыт", "Күн", "Құрылғы (аты жоқ)"]);
  tidyWishes_(getSheet_(SHEET_WISHES, WISH_HEADERS));

  var st = ss.getSheetByName(SHEET_STATS) || ss.insertSheet(SHEET_STATS);
  st.clear();
  st.getRange("A1:B4").setValues([
    ["Көрсеткіш", "Саны"],
    ["Барлық кірулер", "=COUNTA('Кірулер'!A2:A)"],
    ["Бірегей оқушылар (құрылғылар)", "=COUNTUNIQUE('Кірулер'!C2:C)"],
    ["Бүгін кіргендер", "=COUNTIF('Кірулер'!B2:B, TEXT(TODAY(), \"yyyy-mm-dd\"))"]
  ]);
  st.getRange("A6").setValue("Күн бойынша");
  st.getRange("A7").setFormula(
    "=IFERROR(QUERY('Кірулер'!B2:C, \"select B, count(C) where B <> '' group by B order by B desc label B 'Күн', count(C) 'Кірген оқушылар'\", 0), \"Әзірге ешкім кірмеді\")"
  );
  st.getRange("A1:B1").setFontWeight("bold").setBackground("#fde7c4");
  st.getRange("A6").setFontWeight("bold");
  st.setColumnWidth(1, 260);
  st.setColumnWidth(2, 140);

  // Бос қалған әдепкі парақты өшіреміз
  ["Sheet1", "Лист1", "Парақ1", "Лист 1"].forEach(function (n) {
    var s = ss.getSheetByName(n);
    if (s && ss.getSheets().length > 1 && s.getLastRow() === 0) ss.deleteSheet(s);
  });

  ss.setActiveSheet(m);
  SpreadsheetApp.flush();
}
