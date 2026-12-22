import { sb } from './core/supabase.js';

const client = sb();
const gate = document.getElementById('authGate');
const form = document.getElementById('authForm');
const app = document.getElementById('app');
const message = document.getElementById('authMessage');
const submit = document.getElementById('authSubmit');
const loginModeButton = document.getElementById('authLoginMode');
const signupModeButton = document.getElementById('authSignupMode');
const nameInput = document.getElementById('authName');
const nameLabel = document.getElementById('authNameLabel');

let mode = 'login';
let appStarted = false;
let transition = Promise.resolve();
let gateMessage = '';

function showGate(text = gateMessage) {
  gateMessage = text;
  if (app) app.style.display = 'none';
  if (gate) gate.style.display = 'grid';
  if (message) message.textContent = text;
}

function setMode(nextMode) {
  mode = nextMode;
  const signup = mode === 'signup';
  nameInput.hidden = !signup;
  nameLabel.hidden = !signup;
  nameInput.required = signup;
  submit.textContent = signup ? 'Создать аккаунт' : 'Войти';
  loginModeButton.classList.toggle('selected', !signup);
  signupModeButton.classList.toggle('selected', signup);
  message.textContent = '';
}

loginModeButton.addEventListener('click', () => setMode('login'));
signupModeButton.addEventListener('click', () => setMode('signup'));

function ensureLogoutButton() {
  let button = document.getElementById('authLogout');
  if (button) return;
  button = document.createElement('button');
  button.id = 'authLogout';
  button.className = 'btn btn-secondary';
  button.type = 'button';
  button.textContent = 'Выйти';
  button.addEventListener('click', async () => {
    button.disabled = true;
    const { error } = await client.auth.signOut();
    if (error) {
      button.disabled = false;
      window.alert('Не удалось выйти: ' + error.message);
    }
  });
  document.querySelector('.topbar')?.appendChild(button);
}

let adminButton = null;
let adminDialog = null;

async function refreshAdminRequests() {
  const { data, error } = await client.from('app_access')
    .select('email,requested_name,status,enabled,added_at')
    .order('added_at', { ascending: false });
  if (error) throw error;

  const host = adminDialog.querySelector('[data-requests]');
  host.replaceChildren();
  if (!data?.length) {
    host.textContent = 'Заявок пока нет.';
    return;
  }

  const table = document.createElement('table');
  const head = document.createElement('thead');
  head.innerHTML = '<tr><th>Имя</th><th>Email</th><th>Статус</th><th>Действие</th></tr>';
  table.appendChild(head);
  const body = document.createElement('tbody');

  data.forEach((row) => {
    const tr = document.createElement('tr');
    const name = document.createElement('td');
    name.textContent = row.requested_name || '—';
    const email = document.createElement('td');
    email.textContent = row.email;
    const status = document.createElement('td');
    status.textContent = row.status === 'approved' ? 'Одобрен' : row.status === 'rejected' ? 'Отклонён' : 'Ожидает';
    const actions = document.createElement('td');
    const approve = document.createElement('button');
    approve.type = 'button';
    approve.textContent = 'Одобрить';
    approve.disabled = row.enabled;
    approve.addEventListener('click', () => updateAccess(row.email, true));
    const reject = document.createElement('button');
    reject.type = 'button';
    reject.textContent = 'Отклонить';
    reject.disabled = !row.enabled && row.status === 'rejected';
    reject.addEventListener('click', () => updateAccess(row.email, false));
    actions.append(approve, reject);
    tr.append(name, email, status, actions);
    body.appendChild(tr);
  });

  table.appendChild(body);
  host.appendChild(table);
}

async function updateAccess(email, enabled) {
  const { error } = await client.from('app_access').update({
    enabled,
    status: enabled ? 'approved' : 'rejected',
    updated_at: new Date().toISOString()
  }).eq('email', email);
  if (error) {
    window.alert('Не удалось изменить доступ: ' + error.message);
    return;
  }
  await refreshAdminRequests();
}

function ensureAdminPanel() {
  if (adminButton) return;
  adminButton = document.createElement('button');
  adminButton.id = 'authAdmin';
  adminButton.className = 'btn btn-secondary';
  adminButton.type = 'button';
  adminButton.textContent = 'Заявки';
  adminButton.addEventListener('click', async () => {
    adminDialog.style.display = 'grid';
    try {
      await refreshAdminRequests();
    } catch (error) {
      adminDialog.querySelector('[data-requests]').textContent = 'Ошибка загрузки заявок: ' + error.message;
    }
  });

  adminDialog = document.createElement('div');
  adminDialog.className = 'auth-admin-overlay';
  adminDialog.style.display = 'none';
  adminDialog.innerHTML = '<section class="auth-admin-box"><div class="auth-admin-head"><h2>Заявки на доступ</h2><button type="button" data-close>Закрыть</button></div><div data-requests></div></section>';
  adminDialog.querySelector('[data-close]').addEventListener('click', () => { adminDialog.style.display = 'none'; });
  adminDialog.addEventListener('click', (event) => {
    if (event.target === adminDialog) adminDialog.style.display = 'none';
  });
  document.body.appendChild(adminDialog);
  document.querySelector('.topbar')?.appendChild(adminButton);
}

async function showSession(session) {
  transition = transition.then(async () => {
    if (!session) {
      showGate();
      return;
    }

    gateMessage = '';
    message.textContent = '';
    const email = String(session.user?.email || '').trim().toLowerCase();
    const { data, error } = await client.from('app_access')
      .select('email,enabled,status')
      .eq('email', email)
      .limit(1);

    if (error) {
      showGate('Не удалось проверить доступ к сайту. Обновите страницу и попробуйте снова.');
      return;
    }

    const access = data?.[0];
    if (!access?.enabled) {
      const reason = access?.status === 'rejected'
        ? 'Заявка на доступ отклонена.'
        : 'Заявка создана. Дождитесь одобрения администратора.';
      gateMessage = reason;
      await client.auth.signOut();
      showGate(reason);
      return;
    }

    gate.style.display = 'none';
    app.style.display = '';
    if (!appStarted) {
      appStarted = true;
      try {
        await import('./main.js');
      } catch (error) {
        appStarted = false;
        showGate('Не удалось запустить сайт. Обновите страницу и попробуйте снова.');
        console.error('Application startup failed:', error);
        return;
      }
    }

    ensureLogoutButton();
    const { data: isAdmin, error: adminError } = await client.rpc('is_app_admin');
    if (!adminError && isAdmin === true) ensureAdminPanel();
    if (window.lcdrHealth?.ping) window.lcdrHealth.ping();
  }).catch((error) => {
    showGate('Не удалось проверить сессию. Обновите страницу и попробуйте снова.');
    console.error('Authentication check failed:', error);
  });
  return transition;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  gateMessage = '';
  message.textContent = '';
  submit.disabled = true;

  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const password = document.getElementById('authPassword').value;

  try {
    if (mode === 'signup') {
      const fullName = nameInput.value.trim();
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      });
      document.getElementById('authPassword').value = '';
      if (error) {
        message.textContent = 'Не удалось создать аккаунт. Проверьте данные и попробуйте снова.';
        return;
      }
      if (data.session) {
        await showSession(data.session);
      } else {
        message.textContent = 'Аккаунт создан. Подтвердите email, затем войдите. Доступ откроется после одобрения.';
      }
      return;
    }

    const { data, error } = await client.auth.signInWithPassword({ email, password });
    document.getElementById('authPassword').value = '';
    if (error) {
      message.textContent = 'Не удалось войти. Проверьте email и пароль.';
      return;
    }
    await showSession(data.session);
  } catch (error) {
    document.getElementById('authPassword').value = '';
    message.textContent = 'Нет связи с сервисом входа. Проверьте интернет и попробуйте снова.';
  } finally {
    submit.disabled = false;
  }
});

client.auth.onAuthStateChange((_event, session) => { void showSession(session); });
showGate();
client.auth.getSession().then(({ data, error }) => {
  if (error) {
    showGate('Не удалось проверить сессию. Обновите страницу и попробуйте снова.');
    return;
  }
  void showSession(data.session);
});
