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
const emailInput = document.getElementById('authEmail');
const resendButton = document.createElement('button');
resendButton.type = 'button';
resendButton.textContent = 'Отправить письмо подтверждения повторно';
resendButton.hidden = true;
message.insertAdjacentElement('afterend', resendButton);
resendButton.addEventListener('click', async () => {
  const email = emailInput.value.trim().toLowerCase();
  if (!email) {
    message.textContent = 'Введите email, чтобы отправить письмо подтверждения.';
    emailInput.focus();
    return;
  }
  resendButton.disabled = true;
  message.textContent = 'Отправляем письмо подтверждения...';
  message.style.color = '#cbd5e1';
  try {
    const { error } = await client.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: window.location.origin + window.location.pathname }
    });
    if (error) throw error;
    message.textContent = 'Письмо отправлено. Проверьте входящие и папку «Спам». После подтверждения войдите снова.';
    message.style.color = '#86efac';
  } catch (error) {
    message.textContent = 'Не удалось отправить письмо. Подождите немного и попробуйте снова.';
    message.style.color = '#fca5a5';
  } finally {
    resendButton.disabled = false;
  }
});

const authStyle = document.createElement('style');
authStyle.textContent = `
  .auth-gate { min-height:100vh; display:grid; place-items:center; box-sizing:border-box; padding:24px;
    background:#0f172a; color:#f8fafc; font-family:Arial,sans-serif; }
  .auth-card { display:flex; flex-direction:column; gap:12px; box-sizing:border-box; width:min(100%,360px);
    padding:28px; border:1px solid #334155; border-radius:14px; background:#1e293b; box-shadow:0 20px 50px #0005; }
  .auth-card h1 { margin:0 0 8px; font-size:1.5rem; }
  .auth-card label { font-size:.9rem; }
  .auth-card input { padding:12px; border:1px solid #475569; border-radius:8px; background:#0f172a; color:#fff; font:inherit; }
  .auth-card button { margin-top:8px; padding:12px; border:0; border-radius:8px; background:#4f46e5; color:#fff; font:inherit; font-weight:700; cursor:pointer; }
  .auth-card .auth-modes { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .auth-card .auth-modes button { margin:0; background:#334155; }
  .auth-card .auth-modes button.selected { background:#4f46e5; }
  .auth-card button:disabled { opacity:.65; cursor:wait; }
  .auth-card p { min-height:1.25em; margin:4px 0 0; color:#fca5a5; font-size:.9rem; }
  #authLogout,#authAdmin { margin-left:8px; white-space:nowrap; }
  .auth-admin-overlay { position:fixed; inset:0; z-index:100000; display:grid; place-items:center; padding:20px; background:#0009; }
  .auth-admin-box { width:min(100%,720px); max-height:85vh; overflow:auto; padding:20px; border-radius:12px; background:#172033; color:#fff; box-shadow:0 20px 60px #0008; }
  .auth-admin-box table { width:100%; border-collapse:collapse; }
  .auth-admin-box td,.auth-admin-box th { padding:8px; border-bottom:1px solid #ffffff25; text-align:left; }
  .auth-admin-box td:last-child { white-space:nowrap; }
  .auth-delete-access { margin-left:6px; color:#991b1b; }
  .auth-admin-head { display:flex; align-items:center; justify-content:space-between; }
`;
document.head.appendChild(authStyle);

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
  message.style.color = '';
  resendButton.hidden = true;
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
  document.getElementById('topbarTools')?.appendChild(button);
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
  const { data: currentData } = await client.auth.getUser();
  const currentEmail = String(currentData?.user?.email || '').trim().toLowerCase();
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
    const alreadyApproved = row.enabled && row.status === 'approved';
    approve.textContent = alreadyApproved ? 'Доступ открыт' : 'Одобрить и открыть вход';
    approve.disabled = alreadyApproved;
    approve.addEventListener('click', () => updateAccess(row.email, true));
    const reject = document.createElement('button');
    reject.type = 'button';
    reject.textContent = 'Отклонить';
    reject.disabled = !row.enabled && row.status === 'rejected';
    reject.addEventListener('click', () => updateAccess(row.email, false));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Удалить';
    remove.className = 'auth-delete-access';
    remove.disabled = String(row.email || '').trim().toLowerCase() === currentEmail;
    remove.title = remove.disabled ? 'Нельзя удалить текущий аккаунт' : 'Удалить аккаунт и заявку';
    remove.addEventListener('click', () => deleteAccess(row.email));
    actions.append(approve, reject, remove);
    tr.append(name, email, status, actions);
    body.appendChild(tr);
  });

  table.appendChild(body);
  host.appendChild(table);
}

async function deleteAccess(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return;
  if (!window.confirm(
    'Удалить аккаунт ' + normalizedEmail + '?\n\n' +
    'Пользователь потеряет доступ. Его аккаунт и заявка будут удалены безвозвратно.'
  )) return;

  const { error } = await client.functions.invoke('delete-access', {
    body: { email: normalizedEmail }
  });
  if (error) {
    let details = error.message || 'неизвестная ошибка';
    try {
      const response = error.context;
      const body = response && typeof response.json === 'function' ? await response.json() : null;
      if (body?.error) details = body.error;
    } catch (e) {}
    window.alert('Не удалось удалить пользователя: ' + details);
    return;
  }
  await refreshAdminRequests();
}

async function updateAccess(email, enabled) {
  const { error } = await client.functions.invoke('approve-access', {
    body: { email, enabled }
  });
  if (error) {
    let details = error.message || 'неизвестная ошибка';
    try {
      const response = error.context;
      const body = response && typeof response.json === 'function' ? await response.json() : null;
      if (body?.error) details = body.error;
    } catch (e) {}
    window.alert('Не удалось изменить доступ: ' + details);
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
  document.getElementById('topbarTools')?.appendChild(adminButton);
}


let partReportButton = null;
let partReportDialog = null;
let partReportList = null;
let partReportChannel = null;
let partReportToastTimer = null;

async function refreshPartReports() {
  if (!partReportList) return;
  partReportList.replaceChildren();
  const { data, error } = await client.from('part_unavailable_reports')
    .select('id,panel_pn,pn,location,info,part_date,reported_by_name,reported_by_email,created_at')
    .eq('is_reviewed', false)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    partReportButton.textContent = 'Сообщения о частях';
    partReportList.textContent = 'Не удалось загрузить сообщения: ' + error.message;
    return;
  }
  const reports = data || [];
  partReportButton.textContent = reports.length ? 'Сообщения о частях (' + reports.length + ')' : 'Сообщения о частях';
  if (!reports.length) {
    partReportList.textContent = 'Новых сообщений нет.';
    return;
  }
  reports.forEach((report) => {
    const item = document.createElement('article');
    item.className = 'part-report-item';
    item.style.cssText = 'padding:12px;margin:10px 0;border:1px solid #ffffff25;border-radius:9px;background:#0f172a';
    const title = document.createElement('strong');
    title.textContent = (report.panel_pn || 'Panel_pn') + (report.pn ? ' · PN ' + report.pn : '');
    const detail = document.createElement('p');
    detail.textContent = 'Локация: ' + (report.location || '—') + ' · Дата в базе: ' + (report.part_date || '—');
    const info = document.createElement('p');
    info.textContent = 'Описание: ' + (report.info || '—');
    const worker = document.createElement('small');
    worker.textContent = 'Сообщил: ' + (report.reported_by_name || report.reported_by_email) + ' (' + report.reported_by_email + ') · ' + new Date(report.created_at).toLocaleString();
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Удалить';
    remove.style.cssText = 'display:block;margin-top:8px;background:#b91c1c;color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer';
    remove.addEventListener('click', async () => {
      remove.disabled = true;
      const { error: deleteError } = await client.from('part_unavailable_reports')
        .delete()
        .eq('id', report.id);
      if (deleteError) {
        remove.disabled = false;
        window.alert('Не удалось удалить сообщение: ' + deleteError.message);
        return;
      }
      await refreshPartReports();
    });
    item.append(title, detail, info, worker, remove);
    partReportList.appendChild(item);
  });
}

function showPartReportToast(report) {
  let toast = document.querySelector('.part-report-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'part-report-toast';
    toast.style.cssText = 'position:fixed;z-index:100002;top:16px;right:16px;width:min(420px,calc(100vw - 32px));padding:14px 16px;border:1px solid #f59e0b;border-radius:10px;background:#172033;color:#fff;box-shadow:0 14px 40px #0009';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  const title = document.createElement('strong');
  title.textContent = 'Работник сообщил: детали нет';
  const detail = document.createElement('div');
  detail.textContent = (report.panel_pn || 'Panel_pn') +
    (report.pn ? ' · PN ' + report.pn : '') +
    ' · локация ' + (report.location || '—');
  const worker = document.createElement('div');
  worker.textContent = (report.reported_by_name || report.reported_by_email || 'Работник') +
    (report.reported_by_email ? ' (' + report.reported_by_email + ')' : '');
  toast.replaceChildren(title, detail, worker);
  clearTimeout(partReportToastTimer);
  partReportToastTimer = setTimeout(() => toast.remove(), 12000);
}

function stopPartReportNotifications() {
  if (partReportChannel) {
    void client.removeChannel(partReportChannel);
    partReportChannel = null;
  }
  partReportButton?.remove();
  partReportDialog?.remove();
  partReportButton = null;
  partReportDialog = null;
  partReportList = null;
  document.querySelector('.part-report-toast')?.remove();
}

function ensurePartReportNotifications() {
  if (partReportButton) return;
  partReportButton = document.createElement('button');
  partReportButton.className = 'btn btn-secondary';
  partReportButton.type = 'button';
  partReportButton.textContent = 'Сообщения о частях';
  partReportDialog = document.createElement('div');
  partReportDialog.style.cssText = 'position:fixed;inset:0;z-index:100001;display:none;place-items:center;padding:20px;background:#0009';
  const box = document.createElement('section');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.style.cssText = 'width:min(100%,760px);max-height:85vh;overflow:auto;padding:20px;border:1px solid #475569;border-radius:12px;background:#172033;color:#fff;box-shadow:0 20px 60px #0008';
  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px';
  const title = document.createElement('h2');
  title.textContent = 'Сообщения о закончившихся деталях';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Закрыть';
  header.append(title, close);
  partReportList = document.createElement('div');
  box.append(header, partReportList);
  partReportDialog.appendChild(box);
  partReportButton.addEventListener('click', async () => {
    partReportDialog.style.display = 'grid';
    await refreshPartReports();
  });
  close.addEventListener('click', () => { partReportDialog.style.display = 'none'; });
  partReportDialog.addEventListener('click', (event) => {
    if (event.target === partReportDialog) partReportDialog.style.display = 'none';
  });
  document.body.appendChild(partReportDialog);
  document.getElementById('topbarTools')?.appendChild(partReportButton);
  void refreshPartReports();
  partReportChannel = client.channel('part-unavailable-admin')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'part_unavailable_reports'
    }, (payload) => {
      showPartReportToast(payload.new || {});
      void refreshPartReports();
    })
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'part_unavailable_reports'
    }, () => {
      void refreshPartReports();
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') void refreshPartReports();
    });
}

async function showSession(session) {
  transition = transition.then(async () => {
    if (!session) {
      stopPartReportNotifications();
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
    if (!access?.enabled || access.status !== 'approved') {
      const reason = access?.status === 'rejected'
        ? 'Заявка на доступ отклонена.'
        : 'Заявка создана. Дождитесь одобрения администратора. Подтверждать почту не нужно.';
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
        await import('./main.js?v=photo-mobile-camera-2');
      } catch (error) {
        appStarted = false;
        showGate('Не удалось запустить сайт. Обновите страницу и попробуйте снова.');
        console.error('Application startup failed:', error);
        return;
      }
    }

    ensureLogoutButton();
    const { data: isAdmin, error: adminError } = await client.rpc('is_app_admin');
    if (!adminError && isAdmin === true) {
      ensureAdminPanel();
      ensurePartReportNotifications();
    }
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
  resendButton.hidden = true;
  message.style.color = '';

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
        const reason = String(error.message || '');
        if (/already registered|already exists|user exists/i.test(reason)) {
          message.textContent = 'Аккаунт с таким email уже существует. Войдите или используйте восстановление пароля.';
        } else if (/password/i.test(reason)) {
          message.textContent = 'Пароль не прошёл требования сервиса. Используйте более длинный пароль и попробуйте снова.';
        } else if (/rate limit|too many requests/i.test(reason)) {
          message.textContent = 'Слишком много попыток регистрации. Подождите и попробуйте позже.';
        } else if (/signup.*disabled|signups not allowed/i.test(reason)) {
          message.textContent = 'Регистрация сейчас отключена в настройках сайта. Обратитесь к администратору.';
        } else {
          message.textContent = 'Регистрация не удалась: ' + (reason || 'проверьте данные и повторите попытку.');
        }
        return;
      }
      if (data.session) {
        await showSession(data.session);
      } else {
        message.textContent = 'Заявка создана. Подтверждать почту не нужно. После одобрения администратора войдите с этим email и паролем.';
        message.style.color = '#86efac';
        resendButton.hidden = false;
      }
      return;
    }

    const { data, error } = await client.auth.signInWithPassword({ email, password });
    document.getElementById('authPassword').value = '';
    if (error) {
      const unconfirmed = error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message || '');
      if (unconfirmed) {
        message.textContent = 'Сначала подтвердите email по ссылке из письма. Если письма нет, отправьте его повторно.';
        resendButton.hidden = false;
      } else {
        message.textContent = 'Не удалось войти. Проверьте email и пароль.';
      }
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
