import { sb } from './js/core/supabase.js';

const client = sb();
const gate = document.getElementById('gate');
const app = document.getElementById('app');
const loginForm = document.getElementById('loginForm');
const gateMessage = document.getElementById('gateMessage');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('panelPn');
const searchMessage = document.getElementById('searchMessage');
const results = document.getElementById('results');

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

function showGate(message = '') {
  gate.hidden = false;
  app.hidden = true;
  gateMessage.textContent = message;
}

async function showApp(session) {
  if (!session) {
    showGate();
    return;
  }
  gateMessage.textContent = 'Проверяем доступ…';
  const email = String(session.user?.email || '').trim().toLowerCase();
  const { data, error } = await client.from('app_access')
    .select('enabled,status')
    .eq('email', email)
    .maybeSingle();
  if (error) {
    await client.auth.signOut();
    showGate('Не удалось проверить доступ. Попробуйте войти ещё раз.');
    return;
  }
  if (!data?.enabled || data.status !== 'approved') {
    await client.auth.signOut();
    showGate(data?.status === 'rejected'
      ? 'Заявка на доступ отклонена.'
      : 'Доступ появится после одобрения администратора.');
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
      gateMessage.textContent = 'Не удалось войти. Проверьте email и пароль.';
      return;
    }
    await showApp(data.session);
  } catch {
    gateMessage.textContent = 'Нет связи с сервисом входа. Проверьте интернет и попробуйте снова.';
  } finally {
    button.disabled = false;
  }
});

document.getElementById('logout').addEventListener('click', async () => {
  await client.auth.signOut();
  results.replaceChildren();
  showGate();
});

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const panelPn = searchInput.value.trim().toUpperCase();
  if (!panelPn) {
    searchMessage.textContent = 'Введите Panel_pn.';
    results.replaceChildren();
    return;
  }
  const button = searchForm.querySelector('button[type="submit"]');
  button.disabled = true;
  searchMessage.textContent = 'Ищем…';
  results.replaceChildren();
  try {
    const { data, error } = await client.from('pn_base')
      .select('panel_pn,data,pn,location,info')
      .eq('panel_pn', panelPn)
      .order('data', { ascending: false })
      .order('id', { ascending: false });
    if (error) throw error;
    if (!data?.length) {
      searchMessage.textContent = 'Совпадений не найдено.';
      return;
    }
    searchMessage.textContent = 'Найдено записей: ' + data.length;
    results.innerHTML = data.map((row) => {
      const date = row.data ? row.data.split('-').reverse().join('.') : '—';
      return `<article class="result-card">
        <h2>${esc(row.panel_pn || panelPn)}</h2>
        <dl>
          <div><dt>Дата</dt><dd>${esc(date)}</dd></div>
          <div><dt>Локация</dt><dd>${esc(row.location || '—')}</dd></div>
          <div><dt>PN</dt><dd>${esc(row.pn || '—')}</dd></div>
          <div><dt>Описание</dt><dd>${esc(row.info || '—')}</dd></div>
        </dl>
      </article>`;
    }).join('');
  } catch (error) {
    searchMessage.textContent = 'Ошибка поиска. Попробуйте ещё раз.';
    console.error('Part search failed:', error);
  } finally {
    button.disabled = false;
  }
});

client.auth.onAuthStateChange((_event, session) => {
  window.setTimeout(() => { void showApp(session); }, 0);
});

client.auth.getSession().then(({ data, error }) => {
  if (error) showGate('Не удалось проверить сессию. Обновите страницу.');
  else void showApp(data.session);
});
