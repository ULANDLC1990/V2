/* Repair Log (скрытая вкладка «Secret», открывается по Alt+Q).
   Контейнер: <section id="secretPage">. Записи хранятся в таблице repair_log (Supabase).
   Язык: en / uk / pl.
   Печать этикеток после записи: printFinal2BySn из pages/final.js. */
import { sb, hasSupabase } from '../core/supabase.js';
import { esc, copyText, localDate as ymd } from '../core/util.js';
import { resolveLang, onLangChange } from '../i18n.js';
import { printFinal2BySn } from './final.js';

const TABLE = 'repair_log';

// Сокращения -> статус. Данные из таблицы, исправленной вручную
const STATUS_MAP = {
  '1': 'FILM',
  '2': 'SPRAWDZENIE',
  '11': 'FILM WAVING',
  A: 'ABNORMAL',
  AA: 'AUTO PATERN',
  B: 'BOT POL',
  BB: 'DIRTY BOT POL',
  BBB: 'FOREIGN MATERIAL UNDER POL',
  C: 'CROSS LINE',
  CC: 'CELL BROKEN',
  CCC: 'CLOUDING MURA',
  D: 'DIRTY DIFFUSER PLATE',
  DD: 'DIFFUSER PLATE CRACK',
  F: 'FOREIGN MATERIAL',
  FF: 'FOREIGN MATERIAL UNDER DIFF PLATE',
  FFF: 'FLICKERING IMAGE',
  H: 'H-LINE',
  HH: 'H-BLOCK',
  L: 'LED NG',
  LL: 'LC LEAK',
  LLL: 'LIGHT LIKAGE',
  MMM: 'SPRAWDZENIE Maciej M. W. Wisniewski',
  N: 'NO DISPLAY',
  NN: 'PCB NG',
  OK: 'OK',
  P: 'POL UP',
  POL: 'POL BURN',
  PP: 'PUSH MURA',
  PPP: 'PIXEL OUT OF SPECIFICATION',
  R: 'REFLECTOR MURA',
  SCR: 'SCRAP',
  SS: 'SUP-PIN MURA',
  U: 'USZCZELKA',
  V: 'V-LINE',
  VV: 'V-BLOCK',
  VVV: 'V GRAY BLOCK',
  W: 'WADA OC',
  UU: 'UN-USED',
  WTG: 'WAITING'
};

// Коды, которые сразу отправляют запись (без нажатия «+ Добавить»)
const AUTO_SUBMIT_CODES = new Set(['OK', 'SCR', 'WTG', 'UU']);

// Коды, при которых после сохранения печатается этикетка (в том числе в связке)
const PRINT_CODES = new Set(['OK', 'SCR', 'WTG', 'UU']);

// Полные слова статуса, при которых печатается этикетка
const PRINT_WORDS = ['OK', 'SCRAP', 'WAITING', 'UN-USED'];

// Приоритет цвета для статуса из нескольких слов: SCRAP > WAITING > OK
const PRIORITY_COLORS = [
  { word: 'SCRAP', color: '#ef4444', cls: 'st-scrap' },
  { word: 'UN-USED', color: '#F527E4', cls: 'st-un-used' },
  { word: 'WAITING', color: '#facc15', cls: 'st-waiting' },
  { word: 'OK', color: '#22c55e', cls: 'st-ok' }
];

// Цвета остальных статусов (для строк таблицы)
const STATUS_COLORS = {
  LC: '#FFCC99', ABNORMAL: '#FFCC99', CELL: '#FFB266',
  NO: '#FFB266', 'H-LINE': '#FFCCCC', 'V-LINE': '#FFCCCC',
  SPRAWDZENIE: '#D1E8FF'
};

// Тексты интерфейса. Для языков без своего перевода берётся английский
const T = {
  en: {
    title: 'Repair Log', today: 'Today', year: 'Year', sn: 'Serial number', date: 'Date', time: 'Time', status: 'Status',
    printLabels: 'Print labels', pn: 'Part Number', add: '+ Add', statusPh: 'Status (OK, VV, H...)',
    search: 'Search by serial number (all records)', empty: 'No records',
    clear: 'Clear status', errLoad: 'Load error: ', errSave: 'Save error: ',
    noPn: 'PN not found in the database or TRC. Label not printed.',
    trcLogin: 'Log in to TRC in the browser, then try printing again.', trcMissing: 'LCDR–TRC extension is not active on this site. Enable its site access and reload the page.', trcDown: 'The extension is connected, but the TRC lookup timed out. Check the TRC connection and try again.',
    noPrinter: 'Label printing is not available on this page.',
    accessButton: 'Worker access', accessTitle: 'Worker access', accessPhoto: 'Photo search and download', accessLoading: 'Loading workers…', accessNone: 'No approved workers.', accessSaved: 'Access saved.', accessSaveError: 'Could not save access.', accessLoadError: 'Could not load workers.',
    offline: 'No connection. Records are saved on this device and will be sent automatically.', pending: ' Waiting to send: ', sent: 'Sent: ', labelsLeft: 'Connection restored, records sent. Labels were NOT printed for:\n', sendErr: ' Send error: ', baseInfo: 'PN base on this device: ', baseRows: ' rows, updated ', baseLoading: 'not loaded yet'
  },
  uk: {
    title: 'Журнал ремонту', today: 'Сьогодні', year: 'Рік', sn: 'Серійний номер', date: 'Дата', time: 'Час', status: 'Статус',
    printLabels: 'Друк етикеток', pn: 'Part Number', add: '+ Додати', statusPh: 'Статус (OK, VV, H...)',
    search: 'Пошук за серійним номером (уся база)', empty: 'Немає записів',
    clear: 'Очистити статус', errLoad: 'Помилка завантаження: ', errSave: 'Помилка збереження: ',
    noPn: 'PN не знайдено в базі або TRC. Етикетку не надруковано.',
    trcLogin: 'Увійдіть у TRC у браузері й повторіть друк.', trcMissing: 'Розширення LCDR–TRC не активне для цього сайту. Дозвольте доступ до сайту в налаштуваннях розширення й оновіть сторінку.', trcDown: 'Розширення підключене, але запит до TRC не завершився вчасно. Перевірте з’єднання з TRC і повторіть спробу.',
    noPrinter: 'Друк етикеток недоступний на цій сторінці.',
    accessButton: 'Доступ працівників', accessTitle: 'Доступ працівників', accessPhoto: 'Пошук і завантаження фото', accessLoading: 'Завантаження працівників…', accessNone: 'Немає схвалених працівників.', accessSaved: 'Доступ збережено.', accessSaveError: 'Не вдалося зберегти доступ.', accessLoadError: 'Не вдалося завантажити список працівників.',
    offline: 'Немає зв\'язку з базою. Записи збережено на цьому пристрої й відправляться самі.', pending: ' Чекають відправки: ', sent: 'Відправлено: ', labelsLeft: 'Зв\'язок відновлено, записи відправлено. Етикетки НЕ надруковано для:\n', sendErr: ' Помилка відправки: ', baseInfo: 'База PN на пристрої: ', baseRows: ' рядків, оновлена ', baseLoading: 'ще не завантажена'
  },
  pl: {
    title: 'Dziennik napraw', today: 'Dzisiaj', year: 'Rok', sn: 'Numer seryjny', date: 'Data', time: 'Czas', status: 'Status',
    printLabels: 'Druk etykiet', pn: 'Part Number', add: '+ Dodaj', statusPh: 'Status (OK, VV, H...)',
    search: 'Szukaj po numerze seryjnym (cała baza)', empty: 'Brak wpisów',
    clear: 'Wyczyść status', errLoad: 'Błąd ładowania: ', errSave: 'Błąd zapisu: ',
    noPn: 'Nie znaleziono PN w bazie ani TRC. Etykieta nie została wydrukowana.',
    trcLogin: 'Zaloguj się do TRC w przeglądarce i spróbuj ponownie.', trcMissing: 'Rozszerzenie LCDR–TRC nie jest aktywne dla tej strony. Zezwól mu na dostęp do strony i odśwież ją.', trcDown: 'Rozszerzenie jest połączone, ale zapytanie do TRC przekroczyło limit czasu. Sprawdź połączenie z TRC i spróbuj ponownie.',
    noPrinter: 'Drukowanie etykiet jest niedostępne na tej stronie.',
    accessButton: 'Dostęp pracowników', accessTitle: 'Dostęp pracowników', accessPhoto: 'Wyszukiwanie i pobieranie zdjęć', accessLoading: 'Ładowanie pracowników…', accessNone: 'Brak zatwierdzonych pracowników.', accessSaved: 'Dostęp zapisany.', accessSaveError: 'Nie udało się zapisać dostępu.', accessLoadError: 'Nie udało się załadować listy pracowników.',
    offline: 'Brak połączenia z bazą. Wpisy są zapisane na tym urządzeniu i zostaną wysłane automatycznie.', pending: ' Czeka na wysłanie: ', sent: 'Wysłano: ', labelsLeft: 'Połączenie przywrócone, wpisy wysłane. Etykiety NIE zostały wydrukowane dla:\n', sendErr: ' Błąd wysyłania: ', baseInfo: 'Baza PN na urządzeniu: ', baseRows: ' wierszy, zaktualizowana ', baseLoading: 'jeszcze nie wczytana'
  }
};
const tr = () => T[resolveLang(['uk', 'pl', 'en'])];

// Раскладка, градиенты строк и кнопок сокращений
const LAYOUT_CSS = `
#secretPage .rl-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1.25rem;
  align-items: start;
  margin-bottom: 1rem;
}
#secretPage .rl-left { display: flex; flex-direction: column; gap: 0.6rem; min-width: 0; }
#secretPage .rl-top .rl-form { margin: 0; flex-wrap: nowrap; }
#secretPage .rl-top .rl-form input { min-width: 0; flex: 1 1 0; }
#secretPage .rl-top .rl-form .rl-add { flex: 0 0 auto; white-space: nowrap; }
#secretPage .rl-top #rlSearch { width: 100%; max-width: none; margin: 0; }

#secretPage .rl-codes {
  display: grid;
  grid-template-columns: repeat(12, 3rem);
  gap: 6px;
  margin: 0;
}
#secretPage .rl-codes .rl-code {
  width: 3rem;
  height: 2rem;
  min-width: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: #e5e7eb;
  font-family: Consolas, monospace;
  font-size: 0.8rem;
  cursor: pointer;
  transition: filter 0.2s, box-shadow 0.2s;
}
#secretPage .rl-codes .rl-code:hover { filter: brightness(1.2); }

/* Цветные кнопки: тот же градиент и полоска слева, что у строк таблицы */
#secretPage .rl-codes .rl-code.st-ok {
  background: linear-gradient(90deg,
    color-mix(in srgb, #22c55e 45%, transparent) 0%,
    color-mix(in srgb, #22c55e 12%, transparent) 55%,
    transparent 100%);
  border-color: color-mix(in srgb, #22c55e 70%, transparent);
  box-shadow: inset 4px 0 0 #22c55e;
  color: #fff;
}
#secretPage .rl-codes .rl-code.st-waiting {
  background: linear-gradient(90deg,
    color-mix(in srgb, #facc15 45%, transparent) 0%,
    color-mix(in srgb, #facc15 12%, transparent) 55%,
    transparent 100%);
  border-color: color-mix(in srgb, #facc15 70%, transparent);
  box-shadow: inset 4px 0 0 #facc15;
  color: #fff;
}
#secretPage .rl-codes .rl-code.st-scrap {
  background: linear-gradient(90deg,
    color-mix(in srgb, #ef4444 45%, transparent) 0%,
    color-mix(in srgb, #ef4444 12%, transparent) 55%,
    transparent 100%);
  border-color: color-mix(in srgb, #ef4444 70%, transparent);
  box-shadow: inset 4px 0 0 #ef4444;
  color: #fff;
}
#secretPage .rl-codes .rl-code.st-un-used {
  background: linear-gradient(90deg,
    color-mix(in srgb, #F527E4 45%, transparent) 0%,
    color-mix(in srgb, #F527E4 12%, transparent) 55%,
    transparent 100%);
  border-color: color-mix(in srgb, #F527E4 70%, transparent);
  box-shadow: inset 4px 0 0 #F527E4;
  color: #fff;
}

/* Строки таблицы: градиент от цвета статуса и полоска слева */
#secretPage .rl-table tbody tr {
  box-shadow: inset 4px 0 0 var(--row-color, transparent);
  background: linear-gradient(90deg,
    color-mix(in srgb, var(--row-color, transparent) 20%, transparent) 0%,
    color-mix(in srgb, var(--row-color, transparent) 6%, transparent) 40%,
    transparent 75%);
  transition: filter 0.2s;
}
#secretPage .rl-table tbody tr:hover { filter: brightness(1.15); }

/* Двойной клик по серийному номеру: курсор-копирование */
#secretPage .rl-table td.rl-sn { cursor: copy; }

/* Мгновенная подсказка для кнопок сокращений */
#rlTip {
  position: fixed;
  z-index: 99999;
  display: none;
  pointer-events: none;
  padding: 4px 8px;
  background: #111827;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  font-size: 0.8rem;
  white-space: nowrap;
}

#secretPage .rl-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem 1rem; margin: 0 0 1rem; }
#secretPage .rl-head h2 { margin: 0; }
#secretPage .rl-counts { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
#secretPage .rl-print-toggle { display: inline-flex; align-items: center; gap: .55rem; padding: .3rem .8rem; border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-field-bg); cursor: pointer; }
#secretPage .rl-print-toggle span { font-size: .75rem; color: var(--ui-muted); text-transform: uppercase; }
#secretPage .rl-print-toggle input { appearance: none; width: 36px; height: 20px; margin: 0; border-radius: 20px; background: #475569; border: 1px solid #64748b; position: relative; cursor: pointer; }
#secretPage .rl-print-toggle input::after { content: ''; position: absolute; width: 14px; height: 14px; top: 2px; left: 2px; border-radius: 50%; background: #fff; transition: transform .15s; }
#secretPage .rl-print-toggle input:checked { background: #6d28d9; border-color: #a78bfa; }
#secretPage .rl-print-toggle input:checked::after { transform: translateX(16px); }
#secretPage .rl-print-toggle input:focus-visible { outline: 2px solid #a78bfa; outline-offset: 3px; }
#secretPage .rl-count {
  display: flex; align-items: baseline; gap: 0.5rem; padding: 0.3rem 0.8rem;
  border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-field-bg);
}
#secretPage .rl-count span { font-size: 0.75rem; color: var(--ui-muted); text-transform: uppercase; letter-spacing: 0.05em; }
#secretPage .rl-count select {
  background: transparent; color: #fff; border: 0; font: inherit; font-size: 0.95rem; font-weight: 700;
  color-scheme: dark; outline: none; cursor: pointer; padding: 0;
}
#secretPage .rl-count select option { background: #111827; color: #fff; }
#secretPage .rl-count b { font-size: 1.15rem; font-variant-numeric: tabular-nums; color: #fff; }

#secretPage .rl-base { margin: 0 0 0.5rem 0; font-size: 0.78rem; opacity: 0.6; }

#secretPage .rl-net {
  margin: 0 0 0.75rem 0;
  padding: 0.5rem 0.8rem;
  border-radius: 8px;
  background: rgba(250, 204, 21, 0.15);
  border: 1px solid rgba(250, 204, 21, 0.5);
  color: #fde68a;
  font-size: 0.9rem;
}

/* Раскладка зависит от ширины самого блока, а не окна: в узком окне форма и кнопки статусов
   не помещаются в один ряд, поэтому кнопки уходят под форму */
#secretPage .rl-wrap { container-type: inline-size; width: 100%; box-sizing: border-box; }
@container (max-width: 66rem) {
  #secretPage .rl-top { grid-template-columns: minmax(0, 1fr); }
  #secretPage .rl-codes { grid-template-columns: repeat(auto-fill, minmax(3rem, 1fr)); }
  #secretPage .rl-codes .rl-code { width: 100%; }
  #secretPage .rl-top .rl-form { flex-wrap: wrap; }
  #secretPage .rl-top .rl-form input { flex: 1 1 10rem; }
}
`;

// ===== Работа без интернета =====
// Записи без связи ждут в очереди на этом устройстве и отправляются сами, когда связь вернётся.
const QUEUE_KEY = 'rl_queue_v1';
const PRINT_KEY = 'rl_print_labels_v1';
let printLabelsEnabled = true;
try { printLabelsEnabled = localStorage.getItem(PRINT_KEY) !== 'off'; } catch (e) {}
const CACHE_KEY = 'rl_today_cache_v1';
const COUNT_KEY = 'rl_counts_v2';
const YEAR_KEY = 'rl_count_year_v1';   // выбранный год для счётчика; 'cur' = всегда текущий

let cntToday, cntYear, yearSel;
let page, form, snInput, statusInput, searchInput, codesBox, body, netBox, tip;
let allRows = [];
let searchTimer = null;
let netDownUntil = 0;   // до этого момента считаем, что связи нет, и не ждём ответа базы
let flushing = false;
let lastSendErr = '';
let netNoteTimer = null;
let submitting = false;
// Запрос PN в установленное расширение LCDR–TRC. Ответ принимается только от этой страницы.
const trcPending = new Map();
let trcExtensionReady = false;
window.addEventListener('message', (event) => {
  if (event.source !== window || event.origin !== location.origin) return;
  const data = event.data;
  if (data && data.type === 'LCDR_TRC_READY') { trcExtensionReady = true; return; }
  if (!data || data.type !== 'LCDR_TRC_ANSWER' || typeof data.id !== 'string') return;
  const pending = trcPending.get(data.id);
  if (!pending) return;
  clearTimeout(pending.timer);
  trcPending.delete(data.id);
  pending.resolve(data);
});
function requestTrcPn(sn) {
  return new Promise((resolve) => {
    const id = 'rl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    const timer = setTimeout(() => {
      trcPending.delete(id);
      resolve({ error: trcExtensionReady ? 'DOWN' : 'MISSING' });
    }, 15000);
    trcPending.set(id, { resolve, timer });
    window.postMessage({ type: 'LCDR_TRC_ASK', id, sn: String(sn || '').trim().toUpperCase(), what: 'pn' }, location.origin);
  });
}

function cleanTrcPn(answer) {
  const pn = typeof answer?.pn === 'string' ? answer.pn.trim() : '';
  return pn && pn.length <= 200 ? pn : null;
}

function readQueue() {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') || []; } catch (e) { return []; }
}
function writeQueue(q) {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
}

// Ждёт ответ не дольше ms, иначе считаем, что связи нет
function tmo(p, ms) {
  return Promise.race([
    Promise.resolve(p),
    new Promise((_, rej) => setTimeout(() => rej(new Error('network timeout')), ms))
  ]);
}

// Ошибка связи (а не ответ базы): у ответов базы всегда есть код
function isNetErr(err) {
  if (navigator.onLine === false) return true;
  if (err && err.code) return false;
  const m = String((err && (err.message || err)) || '').toLowerCase();
  return /failed to fetch|networkerror|network request failed|load failed|network timeout|fetch/.test(m);
}

function cacheRows() {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ date: ymd(new Date()), rows: allRows })); } catch (e) {}
}
function restoreRows() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c && c.date === ymd(new Date()) && Array.isArray(c.rows)) allRows = c.rows;
  } catch (e) {}
}

// Слова статуса в верхнем регистре
function words(status) {
  return String(status || '').toUpperCase().split(/\s+/).filter(Boolean);
}

// Главный цвет статуса: берётся самое важное слово (SCRAP > WAITING > OK).
// Если таких слов нет, берём первое слово, у которого есть свой цвет.
function primaryColor(status) {
  const w = words(status);
  for (const p of PRIORITY_COLORS) {
    if (w.includes(p.word)) return p;
  }
  for (const x of w) {
    if (STATUS_COLORS[x]) return { color: STATUS_COLORS[x], cls: '' };
  }
  return null;
}

// Цвет строки таблицы
function colorFor(status) {
  const p = primaryColor(status);
  return p ? p.color : 'transparent';
}

// CSS-класс кнопки сокращения по статусу (только OK, WAITING, SCRAP)
function buttonClass(status) {
  const p = primaryColor(status);
  return p && p.cls ? ' ' + p.cls : '';
}

const pad = (n) => String(n).padStart(2, '0');
const localTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

function expandStatus(input) {
  return input.trim().split(/\s+/)
    .map(p => { const u = p.toUpperCase(); return STATUS_MAP[u] || u; })
    .join(' ');
}

// Подписи интерфейса под текущий язык сайта
function applyLang() {
  const t = tr();
  page.querySelector('#rlTitle').textContent = t.title;
  page.querySelector('#rlCntTodayLbl').textContent = t.today;
  page.querySelector('#rlCntYearLbl').textContent = t.year;
  page.querySelector('#rlPrintLabel').textContent = t.printLabels;
  snInput.placeholder = t.sn;
  statusInput.placeholder = t.statusPh;
  page.querySelector('#rlAdd').textContent = t.add;
  page.querySelector('#rlClear').dataset.tip = t.clear;
  searchInput.placeholder = t.search;
  page.querySelector('#thSn').textContent = t.sn;
  page.querySelector('#thDate').textContent = t.date;
  page.querySelector('#thTime').textContent = t.time;
  page.querySelector('#thStatus').textContent = t.status;
  page.querySelector('#thPn').textContent = t.pn;
  render();
  updateNet();
  showCounts();
}

// Записи из очереди (ещё не отправлены) показываются сверху с пометкой ⏳ (🖨✕ = этикетка не напечатана)
function pendingRows() {
  if (searchInput.value.trim()) return [];
  return readQueue().slice().reverse().map(x => ({
    panel_sn: x.sn, repair_date: x.date, repair_time: x.time, status: x.status, pn: x.pn || null, _p: 1, _nl: !!x.noLabel
  }));
}

function render() {
  showCounts();
  const rows = pendingRows().concat(allRows);
  if (!rows.length) {
    body.innerHTML = `<tr><td colspan="5" class="rl-empty">${tr().empty}</td></tr>`;
    return;
  }
  body.innerHTML = rows.map(r => `
    <tr style="--row-color:${colorFor(r.status)}">
      <td class="col-sn rl-sn">${esc(r.panel_sn)}</td>
      <td class="col-date">${esc(r.repair_date)}</td>
      <td class="col-time">${esc(r.repair_time)}</td>
      <td class="col-status">${esc(r.status)}${r._p ? ' ⏳' : ''}${r._nl ? ' 🖨✕' : ''}</td>
      <td class="col-pn">${r.pn ? esc(r.pn) : '—'}</td>
    </tr>`).join('');
}

// Жёлтая полоска сверху: сколько записей ждут отправки
function updateNet(note) {
  const q = readQueue();
  clearTimeout(netNoteTimer);
  if (q.length) {
    netBox.textContent = '⚠ ' + tr().offline + tr().pending + q.length + (lastSendErr ? tr().sendErr + lastSendErr : '');
    netBox.style.display = 'block';
  } else if (note) {
    netBox.textContent = '✔ ' + note;
    netBox.style.display = 'block';
    netNoteTimer = setTimeout(() => { netBox.style.display = 'none'; }, 6000);
  } else {
    netBox.style.display = 'none';
  }
}

// ===== Счётчики: записей за сегодня и за выбранный год (все статусы) =====
// Год по умолчанию текущий и сам меняется в новом году. Выбранный вручную год запоминается.
function curYear() { return String(new Date().getFullYear()); }
function selectedYear() {
  let v = 'cur';
  try { v = localStorage.getItem(YEAR_KEY) || 'cur'; } catch (e) {}
  return /^\d{4}$/.test(v) ? v : curYear();
}
function fillYears() {
  const cy = +curYear(), sel = selectedYear();
  let html = '';
  for (let y = cy; y >= cy - 6; y--) html += `<option value="${y}"${String(y) === sel ? ' selected' : ''}>${y}</option>`;
  if (+sel < cy - 6) html += `<option value="${sel}" selected>${sel}</option>`;
  yearSel.innerHTML = html;
}
function readCounts() {
  try {
    const c = JSON.parse(localStorage.getItem(COUNT_KEY) || 'null');
    if (c && c.day === ymd(new Date())) return c;
  } catch (e) {}
  return null;
}
// Показывает числа из памяти плюс записи из очереди, которые ещё не дошли до базы
function showCounts() {
  if (!cntToday) return;
  fillYears();
  const c = readCounts(), y = selectedYear();
  cntToday.textContent = c && c.today != null ? (c.today + readQueue().length).toLocaleString() : '–';
  const n = c && c.years ? c.years[y] : null;
  // записи из очереди относятся к текущему году
  cntYear.textContent = n != null ? (n + (y === curYear() ? readQueue().length : 0)).toLocaleString() : '–';
}
async function refreshCounts() {
  if (navigator.onLine === false || Date.now() < netDownUntil) { showCounts(); return; }
  const d = ymd(new Date()), y = selectedYear();
  try {
    const db = sb();
    const [a, b] = await Promise.all([
      tmo(db.from(TABLE).select('id', { count: 'exact', head: true }).eq('repair_date', d), 8000),
      tmo(db.from(TABLE).select('id', { count: 'exact', head: true }).gte('repair_date', y + '-01-01').lte('repair_date', y + '-12-31'), 8000)
    ]);
    if (a.error || b.error || a.count == null || b.count == null) throw (a.error || b.error || new Error('no count'));
    const old = readCounts();
    const years = Object.assign({}, old && old.years, { [y]: b.count });
    localStorage.setItem(COUNT_KEY, JSON.stringify({ day: d, today: a.count, years }));
  } catch (e) {}
  showCounts();
}

// Без поиска: записи за сегодня. С поиском: по всей таблице, по SN.
async function load() {
  const q = searchInput.value.trim().toUpperCase();

  // Связи нет: показываем, что есть на устройстве, и не ждём базу
  if (navigator.onLine === false || Date.now() < netDownUntil) { render(); updateNet(); return; }

  let query = sb().from(TABLE).select('*').order('id', { ascending: false });

  if (q) {
    query = query.ilike('panel_sn', `%${q}%`).limit(500);
  } else {
    query = query.eq('repair_date', ymd(new Date())).limit(1000);
  }

  let res;
  try { res = await tmo(query, 8000); } catch (err) { res = { error: err }; }
  const { data, error } = res;
  if (error) {
    if (isNetErr(error)) { netDownUntil = Date.now() + 10000; render(); updateNet(); return; }
    alert(tr().errLoad + error.message);
    return;
  }
  allRows = data;
  if (!q) cacheRows();
  render();
  if (!q) refreshCounts();
}

// Следующий номер за день: 1, 2, 3... и снова с 1 на следующий день
async function nextDailyNo(date) {
  const { data, error } = await sb().from(TABLE)
    .select('log_no')
    .eq('repair_date', date)
    .order('log_no', { ascending: false })
    .limit(1);
  if (error) throw error;
  return data.length ? data[0].log_no + 1 : 1;
}

// Нужна ли печать: проверяем исходные коды (B не должен совпадать с BB, BOT и т.п.)
// и полные слова развёрнутого статуса
function needsPrint(rawInput, status) {
  const rawTokens = String(rawInput || '').trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (rawTokens.some(t => PRINT_CODES.has(t))) return true;
  const w = words(status);
  return PRINT_WORDS.some(p => w.includes(p));
}

// Запись в базу: следующий номер за день и вставка. checkDup = true для записей из очереди:
// если такая запись уже ушла (ответ потерялся), второй раз не пишем.
async function saveRemote(rec, checkDup) {
  const db = sb();
  if (checkDup) {
    const res = await tmo(db.from(TABLE).select('id')
      .eq('panel_sn', rec.sn).eq('repair_date', rec.date).eq('repair_time', rec.time).limit(1), 10000);
    if (res.error) throw res.error;
    if (res.data && res.data.length) return;
  }
  let lastErr = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const logNo = await tmo(nextDailyNo(rec.date), 10000);
      const { error } = await tmo(db.from(TABLE).insert({
        log_no: logNo,
        panel_sn: rec.sn,
        repair_date: rec.date,
        repair_time: rec.time,
        status: rec.status,
        pn: rec.pn || null
      }), 10000);
      if (error) throw error;
      return;
    } catch (err) {
      lastErr = err;
      if (err.code !== '23505') throw err; // повторяем только при конфликте уникального номера
    }
  }
  throw lastErr;
}

// Отправка очереди: по порядку, остановка при первой же проблеме со связью
async function flushQueue() {
  if (flushing || navigator.onLine === false) return;
  const q = readQueue();
  if (!q.length) return;
  flushing = true;
  let sentCount = 0;
  const noLabel = [];
  try {
    while (q.length) {
      const rec = q[0];
      try {
        if (!rec.pn) {
          rec.pn = cleanTrcPn(await requestTrcPn(rec.sn));
          writeQueue(q);
        }
        await saveRemote(rec, true);
      } catch (err) {
        if (isNetErr(err)) { netDownUntil = Date.now() + 10000; lastSendErr = ''; }
        else { lastSendErr = (err && err.message) || String(err); }
        break;
      }
      lastSendErr = '';
      q.shift();
      writeQueue(q);
      sentCount++;
      if (rec.noLabel) noLabel.push(rec.sn);
    }
  } finally {
    flushing = false;
  }
  if (sentCount) {
    netDownUntil = 0;
    await load();
    updateNet(tr().sent + sentCount);
    if (noLabel.length) alert(tr().labelsLeft + noLabel.join('\n'));
  } else {
    render();
    updateNet();
  }
}

// Сохранение записи и печать этикетки, если статус требует печати (в том числе в связке).
// Без связи запись уходит в очередь; печатаются только TBV и TOV, остальные этикетки печатаются позже.
async function submitRecord(sn, status, rawInput) {
  const now = new Date();
  const rec = { sn, status, date: ymd(now), time: localTime(now) };
  const wantPrint = printLabelsEnabled && needsPrint(rawInput, status);

  const skipNet = navigator.onLine === false || Date.now() < netDownUntil;
  let saved = false, lastErr = null;
  let trcAnswer = null;
  if (!skipNet) {
    trcAnswer = await requestTrcPn(sn);
    rec.pn = cleanTrcPn(trcAnswer);
    try {
      await saveRemote(rec, false);
      saved = true;
    } catch (err) {
      lastErr = err;
      if (isNetErr(err)) netDownUntil = Date.now() + 10000;
    }
  }

  if (!saved) {
    if (skipNet || isNetErr(lastErr)) {
      // Нет связи: в очередь
      let labelNow = false;
      if (wantPrint) {
        try { labelNow = !!(await printFinal2BySn(sn, true)); } catch (e) {}
      }
      rec.noLabel = wantPrint && !labelNow;
      const q = readQueue();
      q.push(rec);
      writeQueue(q);
      render();
      updateNet();
      return true;
    }
    alert(tr().errSave + (lastErr && lastErr.message ? lastErr.message : ''));
    return false;
  }

  // Печать один раз на запись, даже если в связке несколько кодов для печати
  if (wantPrint) {
    try {
      let printed = await printFinal2BySn(sn);
      let trcError = '';
      if (!printed) {
        const answer = trcAnswer || await requestTrcPn(sn);
        trcError = answer && answer.error || '';
        if (answer && answer.pn) {
          printed = await printFinal2BySn(sn, false, answer.pn, answer.brand);
        }
      }
      if (!printed) {
        if (trcError === 'LOGIN') alert(tr().trcLogin);
        else if (trcError === 'MISSING') alert(tr().trcMissing);
        else if (trcError === 'DOWN') alert(tr().trcDown);
        else alert(tr().noPn);
      }
    } catch (err) {
      alert(tr().noPn);
    }
  }
  if (readQueue().length) flushQueue(); // связь есть, а в очереди что-то осталось
  return true;
}


async function initPhotoAccessAdmin() {
  try {
    const { data: isAdmin, error: adminError } = await sb().rpc('is_app_admin');
    if (adminError || !isAdmin || !page) return;

    const head = page.querySelector('.rl-head');
    if (!head) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rl-access-btn';
    button.textContent = tr().accessButton;
    button.hidden = true;

    const modal = document.createElement('div');
    modal.className = 'rl-access-overlay';
    modal.innerHTML = '<section class="rl-access-box" role="dialog" aria-modal="true"><div class="rl-access-head"><h3 data-access-title></h3><div><button type="button" class="rl-access-refresh" data-access-refresh>↻</button><button type="button" class="rl-access-close" data-access-close>×</button></div></div><div class="rl-access-list" data-access-list></div><p class="rl-access-status" data-access-status role="status"></p></section>';
    document.body.appendChild(modal);

    const list = modal.querySelector('[data-access-list]');
    const status = modal.querySelector('[data-access-status]');
    const load = async () => {
      list.replaceChildren();
      status.textContent = tr().accessLoading;
      const { data, error } = await sb().from('app_access')
        .select('email,requested_name,enabled,status,can_download_photos')
        .eq('status', 'approved')
        .eq('enabled', true)
        .order('email');
      if (error) {
        status.textContent = tr().accessLoadError;
        return;
      }
      if (!data?.length) {
        status.textContent = tr().accessNone;
        return;
      }
      status.textContent = '';
      data.forEach((worker) => {
        const row = document.createElement('label');
        row.className = 'rl-access-row';
        const identity = document.createElement('span');
        identity.className = 'rl-access-identity';
        const name = document.createElement('b');
        name.textContent = worker.requested_name || worker.email;
        const email = document.createElement('small');
        email.textContent = worker.email;
        identity.append(name, email);
        const description = document.createElement('span');
        description.className = 'rl-access-photo-label';
        description.textContent = tr().accessPhoto;
        const toggle = document.createElement('input');
        toggle.className = 'rl-access-toggle';
        toggle.type = 'checkbox';
        toggle.checked = worker.can_download_photos !== false;
        toggle.setAttribute('aria-label', tr().accessPhoto + ' — ' + worker.email);
        toggle.addEventListener('change', async () => {
          const next = toggle.checked;
          toggle.disabled = true;
          status.textContent = '';
          const { error: saveError } = await sb().from('app_access')
            .update({ can_download_photos: next, updated_at: new Date().toISOString() })
            .eq('email', worker.email);
          toggle.disabled = false;
          if (saveError) {
            toggle.checked = !next;
            status.textContent = tr().accessSaveError;
          } else {
            status.textContent = tr().accessSaved;
          }
        });
        row.append(identity, description, toggle);
        list.appendChild(row);
      });
    };

    modal.querySelector('[data-access-title]').textContent = tr().accessTitle;
    modal.querySelector('[data-access-close]').addEventListener('click', () => modal.classList.remove('open'));
    modal.querySelector('[data-access-refresh]').addEventListener('click', load);
    modal.addEventListener('click', (event) => {
      if (event.target === modal) modal.classList.remove('open');
    });
    button.addEventListener('click', () => {
      modal.classList.add('open');
      void load();
    });
    document.addEventListener('keydown', (event) => {
      if (!event.altKey || event.code !== 'KeyQ' || event.repeat) return;
      button.hidden = !button.hidden;
      if (button.hidden) modal.classList.remove('open');
    });
    onLangChange(() => {
      button.textContent = tr().accessButton;
      modal.querySelector('[data-access-title]').textContent = tr().accessTitle;
    });
    head.appendChild(button);
  } catch (error) {
    console.error('Photo access admin failed:', error);
  }
}

export function init() {
  page = document.getElementById('secretPage');
  if (!page || !hasSupabase()) return;

  // Сокращения в алфавитном порядке
  // data-tip вместо title: подсказка показывается мгновенно (см. #rlTip)
  const codeButtons = Object.keys(STATUS_MAP)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: false, sensitivity: 'base' }))
    .map(code =>
      `<button type="button" class="rl-code${buttonClass(STATUS_MAP[code])}" data-code="${code}" data-tip="${esc(STATUS_MAP[code])}">${code}</button>`)
    .join('');

  const styleEl = document.createElement('style');
  styleEl.textContent = LAYOUT_CSS + '\n' +
    '.rl-head{flex-wrap:wrap}.rl-access-btn{margin-left:auto;padding:8px 12px;border:1px solid #475569;border-radius:8px;background:#1f2937;color:#e5e7eb;cursor:pointer}.rl-access-overlay{display:none;position:fixed;inset:0;z-index:12000;place-items:center;padding:16px;background:rgba(0,0,0,.72)}.rl-access-overlay.open{display:grid}.rl-access-box{width:min(620px,100%);max-height:min(80vh,720px);overflow:auto;padding:18px;border:1px solid #475569;border-radius:14px;background:#111827;color:#f8fafc;box-shadow:0 18px 50px #0009}.rl-access-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.rl-access-head h3{margin:0;color:#c4b5fd}.rl-access-head button{min-width:36px;height:36px;margin-left:6px;border:1px solid #475569;border-radius:8px;background:#263449;color:#fff;cursor:pointer}.rl-access-list{display:grid;gap:8px}.rl-access-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,1fr) 48px;align-items:center;gap:12px;padding:10px 12px;border:1px solid #334155;border-radius:10px;background:#1b2636}.rl-access-identity{display:grid;min-width:0;gap:3px}.rl-access-identity b,.rl-access-identity small{overflow-wrap:anywhere}.rl-access-identity small{color:#94a3b8}.rl-access-photo-label{font-size:13px;color:#cbd5e1}.rl-access-toggle{appearance:none;width:44px;height:25px;margin:0;border:1px solid #64748b;border-radius:99px;background:#334155;position:relative;cursor:pointer;transition:background .15s}.rl-access-toggle::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#e2e8f0;transition:transform .15s}.rl-access-toggle:checked{background:#6d28d9;border-color:#8b5cf6}.rl-access-toggle:checked::after{transform:translateX(19px)}.rl-access-toggle:disabled{opacity:.55;cursor:wait}.rl-access-status{min-height:20px;margin:12px 0 0;color:#cbd5e1}@media(max-width:520px){.rl-access-row{grid-template-columns:minmax(0,1fr) 44px}.rl-access-photo-label{grid-column:1}.rl-access-toggle{grid-column:2;grid-row:1/3}}';
  document.head.appendChild(styleEl);

  page.innerHTML = `
    <div class="rl-wrap">
      <div class="rl-head">
        <h2 id="rlTitle"></h2>
        <div class="rl-counts">
          <div class="rl-count"><span id="rlCntTodayLbl"></span><b id="rlCntToday">–</b></div>
          <div class="rl-count"><span id="rlCntYearLbl"></span><select id="rlYearSel"></select><b id="rlCntYear">–</b></div>
          <label class="rl-print-toggle" title="OK / WAITING / SCRAP / UN-USED"><span id="rlPrintLabel"></span><input id="rlPrintToggle" type="checkbox" role="switch"></label>
        </div>
      </div>
      <div id="rlNet" class="rl-net" style="display:none"></div>
      <div class="rl-top">
        <div class="rl-left">
          <form id="rlForm" class="rl-form">
            <input id="rlSn" autocomplete="off" required>
            <input id="rlStatus" autocomplete="off" required>
            <button type="submit" class="rl-add" id="rlAdd"></button>
          </form>
          <input id="rlSearch" autocomplete="off">
        </div>
        <div class="rl-codes" id="rlCodes">
          ${codeButtons}
          <button type="button" class="rl-code rl-clear" data-action="clear" id="rlClear">✕</button>
        </div>
      </div>
      <div class="rl-table-wrap">
        <table class="rl-table">
          <thead>
            <tr>
              <th class="col-sn" id="thSn"></th>
              <th class="col-date" id="thDate"></th>
              <th class="col-time" id="thTime"></th>
              <th class="col-status" id="thStatus"></th>
              <th class="col-pn" id="thPn"></th>
            </tr>
          </thead>
          <tbody id="rlBody"></tbody>
        </table>
      </div>
    </div>`;

  form = page.querySelector('#rlForm');
  snInput = page.querySelector('#rlSn');
  statusInput = page.querySelector('#rlStatus');
  searchInput = page.querySelector('#rlSearch');
  codesBox = page.querySelector('#rlCodes');
  body = page.querySelector('#rlBody');
  netBox = page.querySelector('#rlNet');
  cntToday = page.querySelector('#rlCntToday');
  cntYear = page.querySelector('#rlCntYear');
  yearSel = page.querySelector('#rlYearSel');
  const printToggle = page.querySelector('#rlPrintToggle');
  printToggle.checked = printLabelsEnabled;
  printToggle.addEventListener('change', () => {
    printLabelsEnabled = printToggle.checked;
    try { localStorage.setItem(PRINT_KEY, printLabelsEnabled ? 'on' : 'off'); } catch (e) {}
  });
  yearSel.addEventListener('change', () => {
    const y = yearSel.value;
    try { localStorage.setItem(YEAR_KEY, y === String(new Date().getFullYear()) ? 'cur' : y); } catch (e) {}
    showCounts();
    refreshCounts();
  });

  // Мгновенная подсказка вместо стандартного title
  tip = document.createElement('div');
  tip.id = 'rlTip';
  document.body.appendChild(tip);

  codesBox.addEventListener('mouseover', (e) => {
    const btn = e.target.closest('.rl-code');
    if (!btn || !btn.dataset.tip) return;
    tip.textContent = btn.dataset.tip;
    tip.style.display = 'block';
    const r = btn.getBoundingClientRect();
    let left = r.left + r.width / 2 - tip.offsetWidth / 2;
    left = Math.max(4, Math.min(left, window.innerWidth - tip.offsetWidth - 4));
    tip.style.left = left + 'px';
    tip.style.top = (r.bottom + 6) + 'px';
  });

  codesBox.addEventListener('mouseout', () => {
    tip.style.display = 'none';
  });

  codesBox.addEventListener('click', (e) => {
    const btn = e.target.closest('.rl-code');
    if (!btn) return;

    if (btn.dataset.action === 'clear') {
      statusInput.value = '';
      statusInput.focus();
      return;
    }

    const code = btn.dataset.code;
    const cur = statusInput.value.trim();
    statusInput.value = cur ? cur + ' ' + code : code;

    // OK, SCR, WTG сразу отправляют запись, как «+ Добавить»
    if (AUTO_SUBMIT_CODES.has(code)) {
      tip.style.display = 'none';
      if (typeof form.requestSubmit === 'function') {
        form.requestSubmit();
      } else {
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
      return;
    }
    statusInput.focus();
  });

  // Двойной клик по серийному номеру: копирование в буфер обмена, без уведомления
  body.addEventListener('dblclick', (e) => {
    const td = e.target.closest('td.rl-sn');
    if (!td) return;
    const sn = td.textContent.trim();
    if (sn) copyText(sn);
  });

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(load, 300);
  });

  // Клик в другое место: текст из поиска очищается, таблица возвращается к записям за сегодня
  searchInput.addEventListener('blur', () => {
    if (!searchInput.value) return;
    clearTimeout(searchTimer);
    searchInput.value = '';
    load();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    const sn = snInput.value.trim().toUpperCase();
    const rawStatus = statusInput.value;
    const status = expandStatus(rawStatus);
    if (!sn || !status) return;

    submitting = true;
    try {
      const ok = await submitRecord(sn, status, rawStatus);
      if (!ok) return;

      snInput.value = '';
      statusInput.value = '';
      snInput.focus();
      load();
    } finally {
      submitting = false;
    }
  });

  // Автоотправка очереди: когда вернулась связь и раз в 10 секунд, пока в очереди что-то есть
  window.addEventListener('online', () => { netDownUntil = 0; flushQueue(); });
  setInterval(() => { if (readQueue().length) flushQueue(); }, 10000);

  onLangChange(applyLang);

  restoreRows();
  applyLang();
  void initPhotoAccessAdmin();
  setTimeout(flushQueue, 2000);
}

// Оболочка вызывает при открытии страницы Repair Log
export function show() {
  if (!page) return;
  applyLang();
  load();
}
