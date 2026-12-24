/* Страница «PN Base» (база деталей). Данные хранятся в Supabase, таблица public.pn_base:
   id, panel_pn, data (date), pn, location, info.
   Контейнер: <section id="pnbasePage">. Язык берётся из общего i18n.js, поддерживаются uk / pl / en.
   Библиотека JsBarcode подключается в index.html обычным <script> (window.JsBarcode).
   Кнопки управляются через data-act (раньше были inline onclick="pb.xxx()"). */
import { APP_CONFIG } from '../core/config.js';
import { sb } from '../core/supabase.js';
import { esc } from '../core/util.js';
import { printInFrame, pageCss } from '../core/print.js';
import { pick, onLangChange } from '../i18n.js';

const CSS = `
#pnbaseSection { container-type:inline-size; width:100%; min-width:0; }
#pnbaseSection .pb-location-card { min-width:0; max-height:min(72vh,760px); overflow:auto; background:#0b111b; border:1px solid #263241; border-radius:12px; padding:12px; color:#d5dde7; box-sizing:border-box; }
#pnbaseSection .pb-location-title { margin:0 0 4px; font-size:16px; }
#pnbaseSection .pb-location-note { color:#aab7c8; font-size:12px; margin:0; }
#pnbaseSection .pb-workspace { display:grid; grid-template-columns:minmax(170px,.8fr) minmax(0,2fr) minmax(170px,.8fr); gap:12px; align-items:start; }
#pnbaseSection .pb-location-column { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-content:start; gap:8px; min-width:0; }
#pnbaseSection .pb-work-column { display:flex; flex-direction:column; gap:12px; min-width:0; }
#pnbaseSection .pb-location-row { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px; min-height:46px; background:#0e1520; border:1px solid #202b39; border-radius:9px; }
#pnbaseSection .pb-location-row { cursor:pointer; }
#pnbaseSection .pb-location-row:hover, #pnbaseSection .pb-location-row:focus-visible { border-color:#4f46e5; background:#151e2b; outline:none; }
#pnbaseSection .pb-location-name { min-width:0; overflow-wrap:anywhere; white-space:normal; font-size:12px; font-weight:700; color:#f1f5f9; }
#pnbaseSection .pb-location-count { color:#cbd5e1; font-size:11px; }
#pnbaseSection .pb-location-bars { display:flex; align-items:end; gap:3px; height:18px; flex:none; }
#pnbaseSection .pb-location-bars i { display:block; width:5px; background:#202936; border-radius:2px 2px 0 0; }
#pnbaseSection .pb-location-bars i:nth-child(1){height:5px} #pnbaseSection .pb-location-bars i:nth-child(2){height:8px} #pnbaseSection .pb-location-bars i:nth-child(3){height:11px} #pnbaseSection .pb-location-bars i:nth-child(4){height:14px} #pnbaseSection .pb-location-bars i:nth-child(5){height:17px}
#pnbaseSection .pb-location-bars i.on:nth-child(1){background:#159447} #pnbaseSection .pb-location-bars i.on:nth-child(2){background:#6f9d14} #pnbaseSection .pb-location-bars i.on:nth-child(3){background:#a78c0a} #pnbaseSection .pb-location-bars i.on:nth-child(4){background:#c66c12} #pnbaseSection .pb-location-bars i.on:nth-child(5){background:#b8372c}
@media (max-width:600px){#pnbaseSection .pb-workspace{display:flex;flex-direction:column;gap:12px} #pnbaseSection .pb-work-column{order:0;width:100%} #pnbaseSection .pb-location-card{order:1;width:100%;max-height:320px;padding:8px} #pnbaseSection .pb-location-column{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px}}
@media(max-width:560px){#pnbaseSection .pb-row .form-group{flex-basis:100%} #pnbaseSection .pb-location-card{max-height:280px} #pnbaseSection .pb-location-column{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:420px){#pnbaseSection .pb-location-row{padding:7px;} #pnbaseSection .data-table{font-size:11px} #pnbaseSection .data-table th,#pnbaseSection .data-table td{padding:4px 5px}}
#pnbaseSection .pb-row { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
#pnbaseSection .pb-row .form-group { flex: 1 1 150px; min-width: min(150px, 100%); }
#pnbaseSection .manual-input-title { font-size: 16px; font-weight: 700; color: #111827; margin-bottom: 10px; }
#pnbaseSection .code-text { font-family: Consolas, 'Courier New', monospace; }
#pnbaseSection .pb-status { font-size: 12px; font-weight: 600; color: #2563EB; margin-top: 8px; }
#pnbaseSection .pb-hint { font-size: 12px; color: #6B7280; margin: 0 0 10px; }
#pnbaseSection #pb_edit { background: #F3F4F6; border: 1px solid #D1D5DB; border-radius: 8px; padding: 14px; margin: 12px 0; }
#pnbaseSection .pb-red { background: #991B1B; }
#pnbaseSection .pb-red:hover { background: #B91C1C; }
#pnbaseSection .pb-mark-brak { margin-left:6px; padding:4px 9px; border:1px solid #ef4444; border-radius:6px; background:#b91c1c; color:#fff; font-weight:800; cursor:pointer; }
#pnbaseSection .pb-mark-brak:hover { background:#dc2626; }
#pnbaseSection .pb-mark-brak:disabled { opacity:.65; cursor:default; }
#pnbaseSection .pb-print { background: none; border: none; cursor: pointer; font-size: 16px; padding: 2px 6px; border-radius: 4px; }
#pnbaseSection .pb-print:hover { background: #E5E7EB; }
#pnbaseSection .pb-actions-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:10px; }
#pnbaseSection .pb-results-scroll { width:100%; max-width:100%; overflow-x:hidden; }
#pnbaseSection .data-table { border-collapse: collapse; width: 100%; min-width: 0; table-layout:fixed; font-size: 12px; color: #111827; }
#pnbaseSection .data-table th, #pnbaseSection .data-table td { overflow-wrap:anywhere; word-break:break-word; white-space:normal; }
#pnbaseSection .data-table th, #pnbaseSection .data-table td { padding: 5px 7px; border-bottom: 1px solid #E5E7EB; text-align: left; }
#pnbaseSection .data-table th:first-child, #pnbaseSection .data-table td:first-child { width:32px; padding-left:3px; padding-right:3px; text-align:center; }
#pnbaseSection .data-table th:nth-child(2), #pnbaseSection .data-table td:nth-child(2) { width:29%; }
#pnbaseSection .data-table th:nth-child(3), #pnbaseSection .data-table td:nth-child(3) { width:29%; }
#pnbaseSection .data-table th:nth-child(4), #pnbaseSection .data-table td:nth-child(4) { width:15%; }
#pnbaseSection .data-table th { background: #F3F4F6; color: #374151; font-weight: 600; }
#pnbaseSection .pb-pn-lookup { display:flex; gap:6px; min-width:0; }
#pnbaseSection .pb-pn-lookup input { min-width:0; flex:1; }
#pnbaseSection .pb-pn-lookup .btn { flex:none; padding:8px 10px; white-space:nowrap; }
#pnbaseSection .pb-info-options { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; }
#pnbaseSection .pb-info-option { display:flex; flex-direction:column; align-items:flex-start; gap:3px; min-width:0; padding:8px 10px; border:1px solid #334155; border-radius:8px; background:#101927; color:#e2e8f0; cursor:pointer; text-align:left; }
#pnbaseSection .pb-info-option strong { color:#f8fafc; font-size:14px; }
#pnbaseSection .pb-info-option span { color:#94a3b8; font-size:11px; line-height:1.2; }
#pnbaseSection .pb-info-option:hover { border-color:#6366f1; background:#172235; }
#pnbaseSection .pb-info-option.is-selected { border-color:#6366f1; background:linear-gradient(135deg,#3730a3,#6d28d9); box-shadow:0 0 0 1px rgba(129,140,248,.25); }
#pnbaseSection .pb-info-option.is-selected span { color:#e0e7ff; }
@media(max-width:560px){#pnbaseSection .pb-info-options{grid-template-columns:repeat(2,minmax(0,1fr))}}
#pnbaseSection .pb-btnrow { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
#pnbaseSection .pb-sync { position: relative; width: 44px; height: 44px; padding: 0; border: none; border-radius: 10px; background: transparent; cursor: pointer; color: #34a853; }
#pnbaseSection .pb-sync:hover { background: rgba(255,255,255,.08); }
#pnbaseSection .pb-sync:disabled { opacity: .6; cursor: default; }
#pnbaseSection .pb-sync svg { width: 34px; height: 34px; display: block; margin: 0 auto; }
#pnbaseSection .pb-sync.pb-spin svg { animation: pbspin 1s linear infinite; }
@keyframes pbspin { to { transform: rotate(360deg); } }
.pb-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; z-index: 10000; }
.pb-box { background: #1f2b35; border: 1px solid #374151; border-radius: 12px; padding: 20px; max-width: 340px; color: #fff; font-size: 14px; text-align: center; }
.pb-box p { margin: 0 0 16px; }
.pb-box .btn { margin: 0 4px; }`;

// Иконка синхронизации (раньше были две встроенные картинки base64): два круговых стрелки
const SYNC_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-15.5-6.2L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.2L21 16"/><path d="M21 21v-5h-5"/></svg>`;

const SECTION = `
<div id="pnbaseSection">
  <div class="pb-workspace">
    <aside class="pb-location-card" aria-label="Decimal locations"><div class="pb-location-column" id="pbLocationLeft" aria-live="polite"></div></aside>
    <div class="pb-work-column">
  <div class="manual-input-card">
    <div class="manual-input-title" data-i18n="addTitle">Bulk Add</div>
    <div class="form-group" style="margin-bottom: 12px;">
      <label data-i18n="labelPanelPn">Panel_pn (List, one per line)</label>
      <textarea id="pb_panelPn" class="form-input code-text" rows="3" placeholder="750TBV500S74HHN000&#10;750TBV500S78AHN000..."></textarea>
    </div>
    <div class="pb-row">
      <div class="form-group"><label data-i18n="labelData">DATA</label><input type="date" id="pb_addData" class="form-input"></div>
      <div class="form-group"><label data-i18n="labelPn">PN</label><div class="pb-pn-lookup"><input type="text" id="pb_addPn" class="form-input code-text" placeholder="203BYQ..."><button class="btn" type="button" data-act="findModels" data-i18n="findModels">Find models</button></div></div>
      <div class="form-group"><label data-i18n="labelLocation">Location</label><input type="text" id="pb_addLocation" class="form-input code-text" placeholder="KUWETA 666"></div>
      <div class="form-group">
        <label data-i18n="labelInfo">Description</label>
        <input type="hidden" id="pb_addInfo">
        <div class="pb-info-options" role="group" aria-label="Description">
          <button class="pb-info-option" type="button" data-act="selectInfo" data-value="1 FILM" aria-pressed="false"><strong>1</strong><span data-i18n="descOne">1 FILM</span></button>
          <button class="pb-info-option" type="button" data-act="selectInfo" data-value="2 FILM" aria-pressed="false"><strong>2</strong><span data-i18n="descTwo">2 FILM</span></button>
          <button class="pb-info-option" type="button" data-act="selectInfo" data-value="DIFFUSER PLATE" aria-pressed="false"><strong>DP</strong><span data-i18n="descDp">DIFFUSER PLATE</span></button>
          <button class="pb-info-option" type="button" data-act="selectInfo" data-value="REFLECTOR" aria-pressed="false"><strong>RF</strong><span data-i18n="descRf">REFLECTOR</span></button>
        </div>
      </div>
    </div>
    <div class="pb-btnrow">
      <button class="btn" data-act="addBulk" data-i18n="btnAdd">+ Add List</button>
      <button class="pb-sync" id="pb_syncBtn" type="button" data-act="sync" data-i18n-title="syncTip" title="Sync with Google Sheets">${SYNC_ICON}</button>
    </div>
    <div id="pb_addStatus" class="pb-status"></div>
  </div>

  <div class="manual-input-card">
    <div class="manual-input-title" data-i18n="searchTitle">Search & Edit</div>
    <div class="pb-row" style="margin-bottom: 6px;">
      <input type="text" id="pb_query" class="form-input code-text" style="flex: 3; min-width: 200px;" data-i18n-placeholder="searchPlaceholder" placeholder="Enter PN or Panel_pn">
      <button class="btn" style="flex: 1;" data-act="search" data-i18n="btnSearch">Search</button>
    </div>
    <div id="pb_searchStatus" class="pb-status"></div>
    <div id="pb_edit" style="display: none;">
      <div class="manual-input-title" data-i18n="editTitle">Edit Found Rows</div>
      <p class="pb-hint" data-i18n="editHint">Leave the field empty if you don't want to change it.</p>
      <div class="pb-row">
        <div class="form-group"><label data-i18n="labelNewData">New Date</label><input type="date" id="pb_editData" class="form-input"></div>
        <div class="form-group"><label data-i18n="labelNewLocation">New Location</label><input type="text" id="pb_editLocation" class="form-input code-text"></div>
        <div class="form-group"><label data-i18n="labelNewInfo">New info</label><input type="text" id="pb_editInfo" class="form-input code-text"></div>
      </div>
      <button class="btn btn-brand" data-act="update" data-i18n="btnUpdate">Apply Changes</button>
    </div>
    <div class="pb-actions-row" id="pb_actions" style="display:none;"><button class="btn pb-red" id="pb_dedupeBtn" type="button" data-act="dedupe" data-i18n="btnDedupe">Remove duplicates</button><button class="btn pb-red" id="pb_brakBtn" type="button" data-act="markBrak" data-i18n="btnBrak" style="display:none;">Brak</button></div>
    <div class="pb-results-scroll"><div id="pb_results"></div></div>
    </div>
    </div>
    <aside class="pb-location-card" aria-label="Standard locations"><div class="pb-location-column" id="pbLocationRight" aria-live="polite"></div></aside>
  </div>
</div>`;

const TABLE = 'pn_base';
const COLS = 'id, panel_pn, data, pn, location, previous_location, info';
const PAGE_SIZE = 1000;   // Supabase отдаёт максимум 1000 строк за запрос, дальше листаем
const CHUNK = 200;        // сколько id отправляем в одном запросе на правку или удаление

const TR = {
  en: {addTitle:"Bulk Add",labelPanelPn:"Panel_pn (List, one per line)",labelData:"DATA",labelPn:"PN",findModels:"Find models",statusModels:"Searching CSGSP...",modelsFound:c=>`✅ Models found: ${c}. Review them and choose a location.`,errLookupPn:"Enter a PN first.",errExtension:"LCDR extension is unavailable. Reload it in Chrome and try again.",errCsgsp:"Open CSGSP and leave Search SBOM by part number open.",errNoModels:"No Customer Model rows found for this PN.",labelLocation:"Location",labelInfo:"Description",descOne:"1 FILM",descTwo:"2 FILM",descDp:"DIFFUSER PLATE",descRf:"REFLECTOR",btnAdd:"+ Add List",searchTitle:"Search & Edit",searchPlaceholder:"Enter PN or Panel_pn",btnSearch:"Search",editTitle:"Edit Found Rows",editHint:"Leave the field empty if you don't want to change it.",labelNewData:"New Date",labelNewLocation:"New Location",labelNewInfo:"New info",btnUpdate:"Apply Changes",statusRecord:"Saving...",statusSearch:"Searching...",statusUpdate:"Updating...",notFound:"Nothing found.",errEnterPn:"Enter at least one Panel_pn",errEnterQuery:"Enter search query",errFillOne:"Fill out at least one field!",confirmUpdate:c=>`Update ${c} rows?`,confirmYes:"Yes",confirmNo:"Cancel",btnDedupe:"Remove duplicates",noDuplicates:"No duplicates.",statusDedupe:"Deleting...",confirmDedupe:c=>`Delete ${c} duplicates? Only the latest entry by date will be kept.`,err:"Error",printTip:"Print label",pasteNoCol:"Customer Model column not found",pasteAdded:c=>`✅ Panel_pn added: ${c}`,msgAdded:c=>`✅ Added rows: ${c}`,msgUpdated:c=>`✅ Updated rows: ${c}`,msgDeleted:c=>`✅ Deleted rows: ${c}`,errNoAccess:"Nothing was changed. Check the access policies of table pn_base in Supabase.",locTitle:"Location occupancy",locNote:"Bars compare locations with the busiest one",locLoading:"Loading locations...",locEmpty:"No locations found.",locError:"Could not load locations.",locParts:"parts",btnBrak:"Set Brak for this PN",msgBrak:"Set Brak for matching PN rows. Previous locations were saved.",brakOnlyPn:"Search by an exact PN to mark its rows Brak.",confirmBrak:c=>`Set Location to Brak for ${c} rows with this PN?`,locWas:" · previous location: "},
  uk: {addTitle:"Масове додавання",labelPanelPn:"Panel_pn (Список з нового рядка)",labelData:"Дата",labelPn:"PN",findModels:"Знайти моделі",statusModels:"Шукаємо в CSGSP...",modelsFound:c=>`✅ Знайдено моделей: ${c}. Перевір список і вибери локацію.`,errLookupPn:"Спочатку введи PN.",errExtension:"Розширення LCDR недоступне. Перезавантаж його в Chrome і спробуй знову.",errCsgsp:"Відкрий CSGSP і залиш відкритою вкладку Search SBOM by part number.",errNoModels:"Для цього PN не знайдено Customer Model.",labelLocation:"Локація",labelInfo:"Опис",descOne:"1 FILM",descTwo:"2 FILM",descDp:"DIFFUSER PLATE",descRf:"REFLECTOR",btnAdd:"+ Додати список",searchTitle:"Пошук та Редагування",searchPlaceholder:"Введіть PN або Panel_pn",btnSearch:"Знайти",editTitle:"Змінити знайдені рядки",editHint:"Залиште поле порожнім, якщо не хочете його змінювати.",labelNewData:"Нова Дата",labelNewLocation:"Нова локація",labelNewInfo:"Новий опис",btnUpdate:"Застосувати зміни",statusRecord:"Запис...",statusSearch:"Пошук...",statusUpdate:"Оновлення...",notFound:"Нічого не знайдено.",errEnterPn:"Введіть хоча б один Panel_pn",errEnterQuery:"Введіть запит",errFillOne:"Заповніть хоча б одне поле!",confirmUpdate:c=>`Оновити ${c} рядків?`,confirmYes:"Так",confirmNo:"Скасувати",btnDedupe:"Видалити дублікати",noDuplicates:"Дублікатів немає.",statusDedupe:"Видалення...",confirmDedupe:c=>`Видалити ${c} дублікатів? Залишиться лише останній запис за датою.`,err:"Помилка",printTip:"Друк етикетки",pasteNoCol:"Колонку Customer Model не знайдено",pasteAdded:c=>`✅ Додано Panel_pn: ${c}`,msgAdded:c=>`✅ Додано рядків: ${c}`,msgUpdated:c=>`✅ Оновлено рядків: ${c}`,msgDeleted:c=>`✅ Видалено рядків: ${c}`,errNoAccess:"Нічого не змінено. Перевірте політики доступу таблиці pn_base у Supabase.",locTitle:"Заповненість локацій",locNote:"Стовпчики порівнюють локації з найбільш завантаженою",locLoading:"Завантаження локацій...",locEmpty:"Локацій не знайдено.",locError:"Не вдалося завантажити локації.",locParts:"частин",btnBrak:"Встановити Brak для PN",msgBrak:"Для рядків із цим PN встановлено Brak. Попередні локації збережено.",brakOnlyPn:"Для позначення введіть точний PN і виконайте пошук.",confirmBrak:c=>`Встановити Brak для ${c} рядків із цим PN?`,locWas:" · раніше: "},
  pl: {addTitle:"Masowe dodawanie",labelPanelPn:"Panel_pn (Lista z nowej linii)",labelData:"Data",labelPn:"PN",findModels:"Znajdź modele",statusModels:"Wyszukiwanie w CSGSP...",modelsFound:c=>`✅ Znaleziono modeli: ${c}. Sprawdź listę i wybierz lokalizację.`,errLookupPn:"Najpierw wpisz PN.",errExtension:"Rozszerzenie LCDR jest niedostępne. Odśwież je w Chrome i spróbuj ponownie.",errCsgsp:"Otwórz CSGSP i pozostaw otwartą kartę Search SBOM by part number.",errNoModels:"Nie znaleziono Customer Model dla tego PN.",labelLocation:"Lokalizacja",labelInfo:"Opis",descOne:"1 FILM",descTwo:"2 FILM",descDp:"DIFFUSER PLATE",descRf:"REFLECTOR",btnAdd:"+ Dodaj listę",searchTitle:"Wyszukiwanie i Edycja",searchPlaceholder:"Wpisz PN lub Panel_pn",btnSearch:"Szukaj",editTitle:"Edytuj znalezione wiersze",editHint:"Pozostaw pole puste, jeśli chcesz je pominąć.",labelNewData:"Nowa Data",labelNewLocation:"Nowa lokalizacja",labelNewInfo:"Nowy opis",btnUpdate:"Zastosuj zmiany",statusRecord:"Zapisywanie...",statusSearch:"Szukanie...",statusUpdate:"Aktualizacja...",notFound:"Nic nie znaleziono.",errEnterPn:"Wprowadź co najmniej jeden Panel_pn",errEnterQuery:"Wprowadź zapytanie",errFillOne:"Wypełnij co najmniej jedno pole!",confirmUpdate:c=>`Zaktualizować ${c} wierszy?`,confirmYes:"Tak",confirmNo:"Anuluj",btnDedupe:"Usuń duplikaty",noDuplicates:"Brak duplikatów.",statusDedupe:"Usuwanie...",confirmDedupe:c=>`Usunąć ${c} duplikatów? Zostanie tylko najnowszy wpis wg daty.`,err:"Błąd",printTip:"Drukuj etykietę",pasteNoCol:"Nie znaleziono kolumny Customer Model",pasteAdded:c=>`✅ Dodano Panel_pn: ${c}`,msgAdded:c=>`✅ Dodano wierszy: ${c}`,msgUpdated:c=>`✅ Zaktualizowano wierszy: ${c}`,msgDeleted:c=>`✅ Usunięto wierszy: ${c}`,errNoAccess:"Nic nie zmieniono. Sprawdź polityki dostępu tabeli pn_base w Supabase.",locTitle:"Zajętość lokalizacji",locNote:"Słupki porównują lokalizacje z najbardziej zajętą",locLoading:"Ładowanie lokalizacji...",locEmpty:"Nie znaleziono lokalizacji.",locError:"Nie udało się załadować lokalizacji.",locParts:"części",btnBrak:"Ustaw Brak dla PN",msgBrak:"Dla wierszy z tym PN ustawiono Brak. Poprzednie lokalizacje zapisano.",brakOnlyPn:"Aby oznaczyć części, wyszukaj dokładny PN.",confirmBrak:c=>`Ustawić Brak dla ${c} wierszy z tym PN?`,locWas:" · poprzednio: "}
};

const SYNC_TR = {
  en: {syncTip:"Sync with Google Sheets",statusSync:"Syncing...",msgSynced:c=>`✅ Google Sheet updated. Rows: ${c}`,errSyncUrl:"Sync link is not set. Add PNBASE_SYNC_URL to config.js"},
  uk: {syncTip:"Синхронізувати з Google Таблицею",statusSync:"Синхронізація...",msgSynced:c=>`✅ Google Таблицю оновлено. Рядків: ${c}`,errSyncUrl:"Не вказано посилання синхронізації. Додайте PNBASE_SYNC_URL у config.js"},
  pl: {syncTip:"Synchronizuj z Arkuszem Google",statusSync:"Synchronizacja...",msgSynced:c=>`✅ Arkusz Google zaktualizowany. Wierszy: ${c}`,errSyncUrl:"Nie ustawiono linku synchronizacji. Dodaj PNBASE_SYNC_URL w config.js"}
};
Object.keys(SYNC_TR).forEach((l) => Object.assign(TR[l], SYNC_TR[l]));

const T = () => pick(TR);
const $ = (id) => document.getElementById(id);
const showToast = (m) => alert(m);
function selectInfo(value) {
  const valid = new Set(['1 FILM', '2 FILM', 'DIFFUSER PLATE', 'REFLECTOR']);
  const selected = valid.has(value) ? value : '';
  $('pb_addInfo').value = selected;
  document.querySelectorAll('#pnbaseSection .pb-info-option').forEach((button) => {
    const active = button.dataset.value === selected;
    button.classList.toggle('is-selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

let sbomRequestId = 0;
function requestCustomerModels(pn) {
  return new Promise((resolve) => {
    const id = 'sbom-' + Date.now() + '-' + (++sbomRequestId);
    const timer = setTimeout(() => {
      window.removeEventListener('message', onAnswer);
      resolve({ error: 'DOWN' });
    }, 30000);
    function onAnswer(event) {
      if (event.source !== window || event.origin !== location.origin ||
          event.data?.type !== 'LCDR_SBOM_ANSWER' || event.data.id !== id) return;
      clearTimeout(timer);
      window.removeEventListener('message', onAnswer);
      resolve(event.data);
    }
    window.addEventListener('message', onAnswer);
    window.postMessage({ type: 'LCDR_SBOM_ASK', id, pn }, location.origin);
  });
}

async function findCustomerModels() {
  const button = document.querySelector('#pnbaseSection [data-act="findModels"]');
  const pn = $('pb_addPn').value.trim().toUpperCase();
  if (!pn) { $('pb_addStatus').textContent = T().errLookupPn; return; }
  button.disabled = true;
  $('pb_addStatus').textContent = T().statusModels;
  try {
    const result = await requestCustomerModels(pn);
    if (result.error) {
      const key = result.error === 'NOGSP' || result.error === 'PAGE' ? 'errCsgsp'
        : result.error === 'NOTFOUND' ? 'errNoModels' : 'errExtension';
      $('pb_addStatus').textContent = T()[key];
      return;
    }
    const models = [...new Set((result.models || []).map(x => String(x).trim().toUpperCase()).filter(Boolean))];
    if (!models.length) { $('pb_addStatus').textContent = T().errNoModels; return; }
    $('pb_panelPn').value = models.join('\n');
    $('pb_addPn').value = String(result.pn || pn).trim().toUpperCase();
    $('pb_addStatus').textContent = T().modelsFound(models.length);
  } catch (error) {
    $('pb_addStatus').textContent = T().errExtension;
  } finally {
    button.disabled = false;
  }
}
let results = [];

const fmtDate = (v) => { if (!v) return ''; const s = String(v), m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}.${m[2]}.${m[1]}` : s; };
const fail = (e) => showToast(T().err + ': ' + (e && e.message ? e.message : e));
const chunks = (arr, n) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; };

const localToday = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
const setDefaultDates = () => {
  const today = localToday();
  const addDate = $('pb_addData'), editDate = $('pb_editData');
  if (addDate && !addDate.value) addDate.value = today;
  if (editDate && !editDate.value) editDate.value = today;
};
const selectLocation = (row) => {
  if (!row) return;
  const location = row.dataset.location;
  if (!location) return;
  $('pb_addLocation').value = location;
  $('pb_editLocation').value = location;
};

async function refreshLocationStats() {
  const host = $('pbLocationLeft');
  const rightHost = $('pbLocationRight');
  if (!host || !rightHost) return;
  host.textContent = T().locLoading;
  rightHost.textContent = T().locLoading;
  try {
    const locations = new Map();
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await sb().from(TABLE).select('id,pn,location').order('id').range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      data.forEach((row) => {
        const raw = String(row.location || '').trim().replace(/\s+/g, ' ').replace(/^REGAL\s+/i, '');
        if (!raw) return;
        const name = raw.replace(/^(\d+)\s*A$/i, '$1a');
        const key = name.toLocaleLowerCase();
        if (!locations.has(key)) locations.set(key, { name, pns: new Set() });
        const pn = String(row.pn || '').trim().toUpperCase();
        if (pn) locations.get(key).pns.add(pn);
      });
      if (data.length < PAGE_SIZE) break;
    }
    const compareNum = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    const mainLocations = [], decimalLocations = [], otherLocations = [];
    [...locations.values()].forEach((item) => {
      const n = item.name;
      const entry = { name:n, count:item.pns.size, pns:[...item.pns].sort(compareNum) };
      if (/^(?:[1-9]|10)$/.test(n) || /^(?:[1-9]|10)a$/i.test(n)) mainLocations.push(entry);
      else if (/^\d+\.\d+$/.test(n)) decimalLocations.push(entry);
      else otherLocations.push(entry);
    });
    const sortLocations = (list) => list.sort((a,b) => compareNum(a.name,b.name));
    sortLocations(mainLocations);
    sortLocations(decimalLocations);
    sortLocations(otherLocations);
    const allLocations = [...mainLocations, ...decimalLocations, ...otherLocations];
    if (!allLocations.length) { host.textContent = T().locEmpty; rightHost.textContent = T().locEmpty; return; }
    const maximum = Math.max(1, ...allLocations.map((item) => item.count));
    const renderRows = (items) => items.map((item) => {
      const active = item.count ? Math.max(1, Math.ceil(item.count / maximum * 5)) : 0;
      const bars = Array.from({length:5}, (_,i) => '<i class="' + (i < active ? 'on' : '') + '"></i>').join('');
      const details = item.pns.length ? item.pns.join('\n') : '—';
      const tooltip = item.name + ' · ' + item.count + ' ' + T().locParts + '\n' + details;
      return '<div class="pb-location-row" data-location="' + esc(item.name) + '" role="button" tabindex="0" title="' + esc(tooltip) + '" aria-label="' + esc(tooltip) + '"><span class="pb-location-name">' + esc(item.name) + '</span><span class="pb-location-bars" aria-hidden="true">' + bars + '</span></div>';
    }).join('');
    host.innerHTML = renderRows([...decimalLocations, ...otherLocations]) || '<div class="pb-location-row">' + esc(T().locEmpty) + '</div>';
    rightHost.innerHTML = renderRows(mainLocations) || '<div class="pb-location-row">' + esc(T().locEmpty) + '</div>';
  } catch (error) {
    host.textContent = T().locError;
    console.error('Could not load location occupancy', error);
  }
}

function applyLang() {
  const title = $('pbLocationTitle'), note = $('pbLocationNote');
  if (title) title.textContent = T().locTitle;
  if (note) note.textContent = T().locNote;
  document.querySelectorAll('#pnbaseSection [data-i18n]').forEach((el) => { const v = T()[el.dataset.i18n]; if (v) el.textContent = v; });
  document.querySelectorAll('#pnbaseSection [data-i18n-title]').forEach((el) => { const v = T()[el.dataset.i18nTitle]; if (v) el.title = v; });
  document.querySelectorAll('#pnbaseSection [data-i18n-placeholder]').forEach((el) => { const v = T()[el.dataset.i18nPlaceholder]; if (v) el.placeholder = v; });
  if (results.length) renderTable(results);
}

function ask(message) {
  return new Promise((resolve) => {
    const o = document.createElement('div'); o.className = 'pb-overlay';
    o.innerHTML = '<div class="pb-box"><p></p><button class="btn" data-y></button><button class="btn btn-secondary" data-n></button></div>';
    o.querySelector('p').textContent = message;
    o.querySelector('[data-y]').textContent = T().confirmYes;
    o.querySelector('[data-n]').textContent = T().confirmNo;
    document.body.appendChild(o);
    const done = (r) => { o.remove(); resolve(r); };
    o.querySelector('[data-y]').onclick = () => done(true);
    o.querySelector('[data-n]').onclick = () => done(false);
    o.addEventListener('click', (e) => { if (e.target === o) done(false); });
  });
}

// ===== запросы к Supabase =====
// Экранируем символы шаблона ilike, чтобы % и _ искались как обычные символы
const likeEsc = (s) => s.replace(/[\\%_]/g, '\\$&');

// Все строки, где колонка подходит под шаблон (листаем по 1000 строк)
async function fetchAll(col, pattern) {
  const out = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await sb().from(TABLE).select(COLS).ilike(col, pattern).order('id').range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return out;
}

// Поиск по PN или Panel_pn (без учёта регистра)
async function findBy(pattern) {
  const [a, b] = await Promise.all([fetchAll('panel_pn', pattern), fetchAll('pn', pattern)]);
  const map = new Map();
  [...a, ...b].forEach((r) => map.set(r.id, r));
  return [...map.values()].map((r) => ({ ...r, rowNumber: r.id }));
}

// Один и тот же PN пишут по-разному: N110109-000270-001 (с дефисами) и SPN110109000270001 (со сканера, без дефисов).
// Ищем по всем вариантам сразу, в какой бы форме номер ни ввели и ни хранился в базе.
function pnVariants(q) {
  const out = [q];
  const m = /^(?:SPN|N)(\d{6})(\d{6})(\d{3})$/.exec(String(q).toUpperCase().replace(/[\s-]/g, ''));
  if (m) {
    const [, a, b, c] = m;
    out.push(`N${a}-${b}-${c}`, `SPN${a}${b}${c}`, `N${a}${b}${c}`, `SPN${a}-${b}-${c}`);
  }
  return [...new Set(out)];
}

// Строки по нескольким шаблонам сразу (без повторов)
async function findByAny(patterns) {
  const lists = await Promise.all(patterns.map(findBy));
  const map = new Map();
  lists.flat().forEach((r) => map.set(r.id, r));
  return [...map.values()];
}

// ===== друк етикетки 130x90 мм =====
function printLabels(data, pn, location) {
  let d = data;
  if (!d) { const n = new Date(); d = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.position = 'absolute'; svg.style.visibility = 'hidden';
  document.body.appendChild(svg);
  window.JsBarcode(svg, String(pn), { format: 'CODE128B', displayValue: false, width: 2, height: 95, margin: 0, lineColor: '#000', background: '#fff' });
  svg.removeAttribute('style'); svg.setAttribute('class', 'print-barcode');
  const bc = svg.outerHTML; document.body.removeChild(svg);
  const blk = (title, val, last) => `<div class="print-block${last ? ' print-block-last' : ''}"><div class="print-title">${title}</div><div class="print-value">${esc(val)}</div></div>`;
  printFrame(`<div class="print-label">${bc}${blk('DATE', fmtDate(d))}${blk('PN', pn)}${blk('LOCATION', location, true)}</div>`);
}

function printFrame(labelHtml) {
  const docHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Label</title><style>
${pageCss(130, 90)}
*{box-sizing:border-box}
.print-label{width:130mm;height:90mm;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif;padding:6mm 6mm 5mm 6mm;overflow:hidden;break-inside:avoid;page-break-inside:avoid}
.print-block{width:100%;max-width:118mm;margin-bottom:3mm}
.print-block-last{margin-bottom:0}
.print-title{font-size:10pt;font-weight:900;line-height:1;margin-bottom:1.5mm}
.print-value{width:100%;max-width:118mm;font-size:16pt;font-weight:900;line-height:1.1;white-space:normal;overflow:visible;overflow-wrap:anywhere;word-break:break-word}
.print-barcode{display:block;width:118mm !important;max-width:118mm !important;height:26mm !important;margin:0 0 4mm 0}
</style></head><body>${labelHtml}</body></html>`;
  printInFrame(docHtml, {
    id: 'pbPrintFrame',
    // якщо текст не влазить: спочатку зменшуємо шрифт, потім штрихкод
    beforePrint: (win) => {
      const el = win.document.querySelector('.print-label');
      if (!el) return;
      const vals = el.querySelectorAll('.print-value'), bar = el.querySelector('.print-barcode');
      let size = 16, scale = 1;
      while (el.scrollHeight > el.clientHeight && (size > 7 || scale > 0.5)) {
        if (size > 7) { size -= 0.5; vals.forEach((v) => { v.style.fontSize = size + 'pt'; }); }
        else { scale -= 0.05; if (bar) bar.style.height = (26 * scale) + 'mm'; }
      }
    }
  });
}

// ===== дії =====
async function addBulk() {
  const panelPns = $('pb_panelPn').value.trim();
  if (!panelPns) return showToast(T().errEnterPn);
  const data = $('pb_addData').value, pn = $('pb_addPn').value.trim(), location = $('pb_addLocation').value.trim(), info = $('pb_addInfo').value.trim();

  // список Panel_pn: по одному в строке, без пустых и повторов внутри списка
  const list = [...new Set(panelPns.split(/\r?\n/).map((s) => s.trim().toUpperCase()).filter(Boolean))];
  if (!list.length) return showToast(T().errEnterPn);
  const rows = list.map((p) => ({ panel_pn: p, data: data || null, pn: pn || null, location: location || null, info: info || null }));

  $('pb_addStatus').textContent = T().statusRecord;
  try {
    for (const part of chunks(rows, 500)) {
      const { error } = await sb().from(TABLE).insert(part);
      if (error) throw error;
    }
  } catch (e) {
    $('pb_addStatus').textContent = '';
    return fail(e);
  }
  $('pb_addStatus').textContent = '';
  printLabels(data, pn, location);
  $('pb_panelPn').value = ''; selectInfo('');
  showToast(T().msgAdded(rows.length));
  void refreshLocationStats();
}

async function search() {
  const q = $('pb_query').value.trim();
  if (!q) return showToast(T().errEnterQuery);
  $('pb_searchStatus').textContent = T().statusSearch;
  $('pb_results').innerHTML = '';
  $('pb_edit').style.display = 'none'; $('pb_actions').style.display = 'none'; $('pb_brakBtn').style.display = 'none';
  try {
    // сначала точное совпадение, если ничего нет, то поиск по части текста
    const pats = pnVariants(q).map(likeEsc);
    let found = await findByAny(pats);
    if (!found.length) found = await findByAny(pats.map((p) => '%' + p + '%'));
    // сначала самые свежие по дате
    found.sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')) || b.id - a.id);
    results = found;
  } catch (e) {
    $('pb_searchStatus').textContent = '';
    return fail(e);
  }
  $('pb_searchStatus').textContent = '';
  if (results.length) {
    setDefaultDates();
    renderTable(results);
    $('pb_edit').style.display = 'block'; $('pb_actions').style.display = 'flex'; updateBrakButton();
  } else $('pb_results').innerHTML = `<p class="pb-hint">${T().notFound}</p>`;
}

function exactPnRows(query) {
  const clean = (value) => String(value || '').replace(/[\s-]/g, '').toUpperCase();
  const variants = new Set(pnVariants(query.trim()).map(clean));
  return results.filter((row) => variants.has(clean(row.pn)));
}
function updateBrakButton() {
  const button = $('pb_brakBtn');
  if (!button) return;
  button.style.display = exactPnRows($('pb_query').value).length ? 'inline-flex' : 'none';
}

function renderTable(data) {
  const x = T();
  let h = '<table class="data-table"><thead><tr><th></th><th>Panel_pn</th><th>' + esc(x.labelPn) + '</th><th>' + esc(x.labelLocation) + '</th><th>' + esc(x.labelInfo) + '</th></tr></thead><tbody>';
  data.forEach((r, i) => {
    const isBrak = String(r.location || '').trim().toLowerCase() === 'brak';
    const shownLocation = isBrak && r.previous_location ? String(r.location) + x.locWas + String(r.previous_location) : r.location;
    h += '<tr><td>' + (i === 0 ? '<button class="pb-print" data-print="0" title="' + esc(x.printTip) + '">🖨️</button>' : '') + '</td><td class="code-text">' + esc(r.panel_pn) + '</td><td class="code-text">' + esc(r.pn) + '</td><td class="code-text">' + esc(shownLocation) + '</td><td>' + esc(r.info) + '</td></tr>';
  });
  $('pb_results').innerHTML = h + '</tbody></table>';
  const b = $('pb_results').querySelector('[data-print]');
  if (b) b.onclick = () => { const r = results[0]; if (r) printLabels(r.data, r.pn, r.location); };
}

async function markBrak() {
  const query = $('pb_query').value.trim();
  const targetRows = exactPnRows(query);
  if (!targetRows.length) return showToast(T().brakOnlyPn);
  if (!(await ask(T().confirmBrak(targetRows.length)))) return;
  $('pb_searchStatus').textContent = T().statusUpdate;
  let done = 0;
  try {
    for (const part of chunks(targetRows.map((row) => row.id), CHUNK)) {
      const { data, error } = await sb().from(TABLE).update({ location: 'Brak' }).in('id', part).select('id');
      if (error) throw error;
      done += data.length;
    }
  } catch (error) {
    $('pb_searchStatus').textContent = '';
    return fail(error);
  }
  $('pb_searchStatus').textContent = '';
  if (!done) return showToast(T().errNoAccess);
  showToast(T().msgBrak);
  void refreshLocationStats();
  setTimeout(search, 300);
}
async function update() {
  if (!results.length) return;
  const ids = results.map((r) => r.id);
  const nd = $('pb_editData').value, nl = $('pb_editLocation').value.trim(), ni = $('pb_editInfo').value.trim();
  if (!nd && !nl && !ni) return showToast(T().errFillOne);
  if (!(await ask(T().confirmUpdate(ids.length)))) return;

  const patch = {};
  if (nd) patch.data = nd;
  if (nl) patch.location = nl;
  if (ni) patch.info = ni;

  $('pb_searchStatus').textContent = T().statusUpdate;
  let done = 0;
  try {
    for (const part of chunks(ids, CHUNK)) {
      const { data, error } = await sb().from(TABLE).update(patch).in('id', part).select('id');
      if (error) throw error;
      done += data.length;
    }
  } catch (e) {
    $('pb_searchStatus').textContent = '';
    return fail(e);
  }
  $('pb_searchStatus').textContent = '';
  // 0 строк без ошибки значит, что политики Supabase не разрешили изменение
  if (!done) return showToast(T().errNoAccess);

  const f = results[0];
  printLabels(nd || f.data || '', f.pn || '', nl || f.location || '');
  $('pb_editData').value = localToday(); $('pb_editLocation').value = ''; $('pb_editInfo').value = '';
  setTimeout(search, 700);
  void refreshLocationStats();
  showToast(T().msgUpdated(done));
}

// дублікати: по Panel_pn лишається рядок з найпізнішою датою
function findDuplicates(rows) {
  const groups = {};
  rows.forEach((r) => { const k = String(r.panel_pn || '').trim().toUpperCase(); if (k) (groups[k] = groups[k] || []).push(r); });
  const del = [];
  Object.values(groups).forEach((g) => {
    if (g.length < 2) return;
    g.sort((a, b) => { const d = String(b.data || '').localeCompare(String(a.data || '')); return d !== 0 ? d : b.id - a.id; });
    g.slice(1).forEach((r) => del.push({ id: r.id, panel_pn: r.panel_pn }));
  });
  return del;
}

async function dedupe() {
  const del = findDuplicates(results);
  if (!del.length) return showToast(T().noDuplicates);
  if (!(await ask(T().confirmDedupe(del.length)))) return;
  $('pb_searchStatus').textContent = T().statusDedupe;
  let done = 0;
  try {
    for (const part of chunks(del.map((r) => r.id), CHUNK)) {
      const { data, error } = await sb().from(TABLE).delete().in('id', part).select('id');
      if (error) throw error;
      done += data.length;
    }
  } catch (e) {
    $('pb_searchStatus').textContent = '';
    return fail(e);
  }
  $('pb_searchStatus').textContent = '';
  if (!done) return showToast(T().errNoAccess);
  showToast(T().msgDeleted(done));
  void refreshLocationStats();
  search();
}

// ===== синхронизация с Google Таблицей (Apps Script) =====
async function sync() {
  const url = APP_CONFIG.PNBASE_SYNC_URL;
  if (!url) return showToast(T().errSyncUrl);
  const btn = $('pb_syncBtn');
  btn.disabled = true; btn.classList.add('pb-spin');
  $('pb_addStatus').textContent = T().statusSync;
  try {
    const res = await fetch(url, { method: 'GET' });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'sync failed');
    $('pb_addStatus').textContent = '';
    showToast(T().msgSynced(j.rows));
    void refreshLocationStats();
  } catch (e) {
    $('pb_addStatus').textContent = '';
    fail(e);
  } finally {
    btn.disabled = false; btn.classList.remove('pb-spin');
  }
}

const ACTIONS = { addBulk, search, update, dedupe, sync, markBrak, findModels: findCustomerModels };

export function init() {
  const page = document.getElementById('pnbasePage');
  if (!page) return;

  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  page.innerHTML = SECTION;
  setDefaultDates();

  // Кнопки через делегирование (раньше inline onclick)
  page.addEventListener('click', (e) => {
    const locationRow = e.target.closest('.pb-location-row[data-location]');
    if (locationRow) { selectLocation(locationRow); return; }
    const b = e.target.closest('[data-act]');
    if (b?.dataset.act === 'selectInfo') { selectInfo(b.dataset.value); return; }
    if (b && ACTIONS[b.dataset.act]) ACTIONS[b.dataset.act]();
  });

  page.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const locationRow = e.target.closest('.pb-location-row[data-location]');
    if (!locationRow) return;
    e.preventDefault();
    selectLocation(locationRow);
  });

  // ===== вставка таблиці з QSP у Panel_pn: лишається тільки колонка Customer Model =====
  $('pb_panelPn').addEventListener('paste', (e) => {
    const text = (e.clipboardData || window.clipboardData).getData('Text');
    if (!text || !text.includes('\t')) return; // звичайний список з нового рядка — вставляється як є
    e.preventDefault();

    const rows = text.split(/\r?\n/).map((l) => l.split('\t').map((c) => c.trim()));

    // колонку шукаємо за заголовком "Customer Model"; якщо заголовка немає у виділенні — це 3-тя колонка
    let col = 2;
    for (const r of rows) {
      const i = r.findIndex((c) => c.toLowerCase() === 'customer model');
      if (i !== -1) { col = i; break; }
    }

    const seen = new Set();
    const values = [];
    rows.forEach((r) => {
      const v = (r[col] || '').toUpperCase();
      // тільки схожі на Panel_pn (літери/цифри): відсікає заголовки та службові рядки
      if (/^[A-Z0-9]{8,}$/.test(v) && !seen.has(v)) { seen.add(v); values.push(v); }
    });

    if (!values.length) return showToast(T().pasteNoCol);

    const ta = e.target;
    ta.setRangeText(values.join('\n'), ta.selectionStart, ta.selectionEnd, 'end');
    showToast(T().pasteAdded(values.length));
  });

  onLangChange(applyLang);
  applyLang();
  void refreshLocationStats();
  window.addEventListener('focus', refreshLocationStats);
}
