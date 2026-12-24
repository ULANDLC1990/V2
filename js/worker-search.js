import { sb } from './core/supabase.js';
import { getLang, setLang, onLangChange } from './i18n.js';

const client = sb();
const gate = document.getElementById('gate');
const app = document.getElementById('app');
const loginForm = document.getElementById('loginForm');
const gateMessage = document.getElementById('gateMessage');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('panelPn');
const searchMessage = document.getElementById('searchMessage');
const results = document.getElementById('results');

const TEXT = {
  en: { title:'Parts search', loginHint:'Sign in with your approved LCDR HUB account.', login:'Sign in', email:'Email', password:'Password', logout:'Sign out', searchLabel:'Panel_pn', searchPlaceholder:'Enter or scan Panel_pn', find:'Search', checking:'Checking access…', accessError:'Could not check access. Sign in again.', rejected:'Your access request was rejected.', pending:'Access will be available after an administrator approves it.', loginError:'Could not sign in. Check your email and password.', networkError:'Could not connect to the sign-in service. Check your internet connection and try again.', enterPanel:'Enter Panel_pn.', searching:'Searching…', notFound:'No matching records found.', found:'Records found:', date:'Date', location:'Location', pn:'PN', description:'Description', searchError:'Search failed. Try again.', chooseLanguage:'Choose language' },
  uk: { title:'Пошук деталей', loginHint:'Увійдіть за схваленим обліковим записом LCDR HUB.', login:'Вхід', email:'Електронна пошта', password:'Пароль', logout:'Вийти', searchLabel:'Panel_pn', searchPlaceholder:'Введіть або відскануйте Panel_pn', find:'Знайти', checking:'Перевіряємо доступ…', accessError:'Не вдалося перевірити доступ. Увійдіть ще раз.', rejected:'Запит на доступ відхилено.', pending:'Доступ відкриють після схвалення адміністратора.', loginError:'Не вдалося увійти. Перевірте пошту й пароль.', networkError:'Немає зв’язку зі службою входу. Перевірте інтернет і спробуйте ще раз.', enterPanel:'Введіть Panel_pn.', searching:'Шукаємо…', notFound:'Збігів не знайдено.', found:'Знайдено записів:', date:'Дата', location:'Локація', pn:'PN', description:'Опис', searchError:'Помилка пошуку. Спробуйте ще раз.', chooseLanguage:'Виберіть мову' },
  pl: { title:'Wyszukiwanie części', loginHint:'Zaloguj się zatwierdzonym kontem LCDR HUB.', login:'Logowanie', email:'Adres e-mail', password:'Hasło', logout:'Wyloguj', searchLabel:'Panel_pn', searchPlaceholder:'Wpisz lub zeskanuj Panel_pn', find:'Szukaj', checking:'Sprawdzamy dostęp…', accessError:'Nie udało się sprawdzić dostępu. Zaloguj się ponownie.', rejected:'Zgłoszenie dostępu zostało odrzucone.', pending:'Dostęp zostanie przyznany po zatwierdzeniu przez administratora.', loginError:'Nie udało się zalogować. Sprawdź e-mail i hasło.', networkError:'Brak połączenia z usługą logowania. Sprawdź internet i spróbuj ponownie.', enterPanel:'Wpisz Panel_pn.', searching:'Szukamy…', notFound:'Nie znaleziono pasujących wyników.', found:'Znalezione wpisy:', date:'Data', location:'Lokalizacja', pn:'PN', description:'Opis', searchError:'Błąd wyszukiwania. Spróbuj ponownie.', chooseLanguage:'Wybierz język' }
};
const t = (key) => TEXT[getLang()]?.[key] || TEXT.en[key] || key;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

let lastRows = [];
let lastTerm = '';

function renderResults(data, term) {
  const language = getLang();
  const dateLocale = language === 'uk' ? 'uk-UA' : language === 'pl' ? 'pl-PL' : 'en-US';
  results.innerHTML = data.map((row) => {
    const date = row.data ? new Date(row.data + 'T00:00:00').toLocaleDateString(dateLocale) : '—';
    return `<article class="result-card">
      <h2>${esc(row.panel_pn || term)}</h2>
      <dl>
        <div><dt>${t('date')}</dt><dd>${esc(date)}</dd></div>
        <div><dt>${t('location')}</dt><dd>${esc(row.location || '—')}</dd></div>
        <div><dt>${t('pn')}</dt><dd>${esc(row.pn || '—')}</dd></div>
        <div><dt>${t('description')}</dt><dd>${esc(row.info || '—')}</dd></div>
      </dl>
    </article>`;
  }).join('');
}
function applyLanguage() {
  const language = getLang();
  document.documentElement.lang = language;
  document.title = t('title') + ' · LCDR HUB';
  document.getElementById('gateTitle').textContent = t('title');
  document.getElementById('appTitle').textContent = t('title');
  document.getElementById('loginHint').textContent = t('loginHint');
  document.getElementById('emailLabel').textContent = t('email');
  document.getElementById('passwordLabel').textContent = t('password');
  loginForm.querySelector('button[type="submit"]').textContent = t('login');
  document.getElementById('logout').textContent = t('logout');
  document.getElementById('searchLabel').textContent = t('searchLabel');
  searchInput.placeholder = t('searchPlaceholder');
  searchForm.querySelector('button[type="submit"]').textContent = t('find');
  const host = document.getElementById('workerLanguage');
  host.setAttribute('aria-label', t('chooseLanguage'));
  host.querySelectorAll('[data-language]').forEach((button) => {
    const selected = button.dataset.language === language;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', button.dataset.language === 'uk' ? 'Українська' : button.dataset.language === 'pl' ? 'Polski' : 'English');
  });
  if (lastRows.length) {
    searchMessage.textContent = t('found') + ' ' + lastRows.length;
    renderResults(lastRows, lastTerm);
  }
}
function showGate(message = '') {
  gate.hidden = false;
  app.hidden = true;
  gateMessage.textContent = message;
}

const languageHost = document.getElementById('workerLanguage');
for (const [code, short] of [['uk', 'UA'], ['pl', 'PL'], ['en', 'EN']]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.language = code;
  button.textContent = short;
  button.addEventListener('click', () => setLang(code));
  languageHost.appendChild(button);
}
onLangChange(applyLanguage);
applyLanguage();

async function showApp(session) {
  if (!session) {
    showGate();
    return;
  }
  gateMessage.textContent = t('checking');
  const email = String(session.user?.email || '').trim().toLowerCase();
  const { data, error } = await client.from('app_access')
    .select('enabled,status')
    .eq('email', email)
    .maybeSingle();
  if (error) {
    await client.auth.signOut();
    showGate(t('accessError'));
    return;
  }
  if (!data?.enabled || data.status !== 'approved') {
    await client.auth.signOut();
    showGate(data?.status === 'rejected' ? t('rejected') : t('pending'));
    return;
  }
  gate.hidden = true;
  app.hidden = false;
  document.getElementById('signedInAs').textContent = email;
  searchInput.focus();
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  gateMessage.textContent = '';
  try {
    const email = document.getElementById('email').value.trim().toLowerCase();
    const password = document.getElementById('password').value;
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    document.getElementById('password').value = '';
    if (error) {
      gateMessage.textContent = t('loginError');
      return;
    }
    await showApp(data.session);
  } catch {
    gateMessage.textContent = t('networkError');
  } finally {
    button.disabled = false;
  }
});

document.getElementById('logout').addEventListener('click', async () => {
  await client.auth.signOut();
  lastRows = [];
  results.replaceChildren();
  showGate();
});

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const panelPn = searchInput.value.trim().toUpperCase();
  if (!panelPn) {
    searchMessage.textContent = t('enterPanel');
    results.replaceChildren();
    return;
  }
  const button = searchForm.querySelector('button[type="submit"]');
  button.disabled = true;
  searchMessage.textContent = t('searching');
  results.replaceChildren();
  try {
    const { data, error } = await client.from('pn_base')
      .select('panel_pn,data,pn,location,info')
      .eq('panel_pn', panelPn)
      .order('data', { ascending: false })
      .order('id', { ascending: false });
    if (error) throw error;
    if (!data?.length) {
      lastRows = [];
      searchMessage.textContent = t('notFound');
      return;
    }
    lastRows = data;
    lastTerm = panelPn;
    searchMessage.textContent = t('found') + ' ' + data.length;
    renderResults(data, panelPn);
  } catch (error) {
    searchMessage.textContent = t('searchError');
    console.error('Part search failed:', error);
  } finally {
    button.disabled = false;
  }
});

client.auth.onAuthStateChange((_event, session) => {
  window.setTimeout(() => { void showApp(session); }, 0);
});

client.auth.getSession().then(({ data, error }) => {
  if (error) showGate(t('sessionError'));
  else void showApp(data.session);
});
