import { sb } from './core/supabase.js';
import { getLang, setLang, onLangChange } from './i18n.js';

const AUTH_TEXT = {"en":{"login":"Sign in","register":"Register","name":"Name","email":"Email address @tpv-tech.com","password":"Password","create":"Create account","resend":"Resend confirmation email","emailRequired":"Enter your email to resend the confirmation message.","sending":"Sending confirmation email…","sent":"Email sent. Check your inbox and spam folder, then sign in again.","sendError":"Could not send the email. Wait a little and try again.","logout":"Sign out","logoutError":"Could not sign out: {details}","noRequests":"There are no requests yet.","colName":"Name","colStatus":"Status","colAction":"Action","approved":"Approved","rejected":"Rejected","waiting":"Pending","accessOpen":"Access open","approve":"Approve and allow sign in","reject":"Reject","delete":"Delete","deleteCurrent":"You cannot delete the current account","deleteAccount":"Delete account and request","confirmDelete":"Delete account {email}?\\n\\nThe user will lose access. Their account and request will be permanently deleted.","deleteError":"Could not delete the user: {details}","accessError":"Could not change access: {details}","requests":"Requests","accessRequests":"Access requests","close":"Close","requestsError":"Could not load requests: {details}","partReports":"Part reports","reportsCount":"Part reports ({count})","reportsError":"Could not load reports: {details}","noReports":"There are no new reports.","location":"Location","dbDate":"Date in database","description":"Description","reportedBy":"Reported by","workerReported":"Worker reported: part unavailable","worker":"Worker","reportLocation":"location","deleteReportError":"Could not delete the report: {details}","emailExists":"An account with this email already exists. Sign in or use password recovery.","weakPassword":"The password does not meet the service requirements. Use a longer password and try again.","rateLimit":"Too many registration attempts. Wait and try again later.","signupDisabled":"Registration is currently disabled in the site settings. Contact the administrator.","signupFailed":"Registration failed: {details}","signupSuccess":"Request created. Email confirmation is not needed. After an administrator approves it, sign in with this email and password.","unconfirmed":"First confirm your email using the link in the message. If you did not receive it, resend the message.","loginFailed":"Could not sign in. Check your email and password.","network":"Could not connect to the sign-in service. Check your internet connection and try again.","accessCheck":"Could not check site access. Refresh the page and try again.","rejectedMessage":"Your access request was rejected.","pendingMessage":"Your request was created. Wait for administrator approval. Email confirmation is not needed.","startupError":"Could not start the site. Refresh the page and try again.","sessionError":"Could not check the session. Refresh the page and try again.","chooseLanguage":"Choose language","genericError":"unknown error"},"uk":{"login":"Вхід","register":"Реєстрація","name":"Ім’я","email":"Електронна пошта @tpv-tech.com","password":"Пароль","create":"Створити обліковий запис","resend":"Надіслати лист підтвердження повторно","emailRequired":"Введіть електронну пошту, щоб надіслати лист підтвердження.","sending":"Надсилаємо лист підтвердження…","sent":"Лист надіслано. Перевірте вхідні та папку «Спам», потім увійдіть знову.","sendError":"Не вдалося надіслати лист. Зачекайте трохи й спробуйте ще раз.","logout":"Вийти","logoutError":"Не вдалося вийти: {details}","noRequests":"Заявок поки немає.","colName":"Ім’я","colStatus":"Статус","colAction":"Дія","approved":"Схвалено","rejected":"Відхилено","waiting":"Очікує","accessOpen":"Доступ відкрито","approve":"Схвалити й дозволити вхід","reject":"Відхилити","delete":"Видалити","deleteCurrent":"Не можна видалити поточний обліковий запис","deleteAccount":"Видалити обліковий запис і заявку","confirmDelete":"Видалити обліковий запис {email}?\\n\\nКористувач втратить доступ. Його обліковий запис і заявку буде видалено безповоротно.","deleteError":"Не вдалося видалити користувача: {details}","accessError":"Не вдалося змінити доступ: {details}","requests":"Заявки","accessRequests":"Заявки на доступ","close":"Закрити","requestsError":"Не вдалося завантажити заявки: {details}","partReports":"Повідомлення про деталі","reportsCount":"Повідомлення про деталі ({count})","reportsError":"Не вдалося завантажити повідомлення: {details}","noReports":"Нових повідомлень немає.","location":"Локація","dbDate":"Дата в базі","description":"Опис","reportedBy":"Повідомив","workerReported":"Працівник повідомив: деталі немає","worker":"Працівник","reportLocation":"локація","deleteReportError":"Не вдалося видалити повідомлення: {details}","emailExists":"Обліковий запис із такою поштою вже існує. Увійдіть або скористайтеся відновленням пароля.","weakPassword":"Пароль не відповідає вимогам сервісу. Використайте довший пароль і спробуйте ще раз.","rateLimit":"Забагато спроб реєстрації. Зачекайте й спробуйте пізніше.","signupDisabled":"Реєстрацію зараз вимкнено в налаштуваннях сайту. Зверніться до адміністратора.","signupFailed":"Не вдалося зареєструватися: {details}","signupSuccess":"Заявку створено. Підтверджувати пошту не потрібно. Після схвалення адміністратора увійдіть із цією поштою та паролем.","unconfirmed":"Спочатку підтвердьте пошту за посиланням у листі. Якщо листа немає, надішліть його повторно.","loginFailed":"Не вдалося увійти. Перевірте пошту й пароль.","network":"Немає зв’язку зі службою входу. Перевірте інтернет і спробуйте ще раз.","accessCheck":"Не вдалося перевірити доступ до сайту. Оновіть сторінку й спробуйте ще раз.","rejectedMessage":"Запит на доступ відхилено.","pendingMessage":"Заявку створено. Дочекайтеся схвалення адміністратора. Підтверджувати пошту не потрібно.","startupError":"Не вдалося запустити сайт. Оновіть сторінку й спробуйте ще раз.","sessionError":"Не вдалося перевірити сеанс. Оновіть сторінку й спробуйте ще раз.","chooseLanguage":"Виберіть мову","genericError":"невідома помилка"},"pl":{"login":"Logowanie","register":"Rejestracja","name":"Imię","email":"Adres e-mail @tpv-tech.com","password":"Hasło","create":"Utwórz konto","resend":"Wyślij ponownie e-mail potwierdzający","emailRequired":"Wpisz adres e-mail, aby ponownie wysłać wiadomość potwierdzającą.","sending":"Wysyłamy wiadomość potwierdzającą…","sent":"Wiadomość została wysłana. Sprawdź skrzynkę i folder spam, a następnie zaloguj się ponownie.","sendError":"Nie udało się wysłać wiadomości. Odczekaj chwilę i spróbuj ponownie.","logout":"Wyloguj","logoutError":"Nie udało się wylogować: {details}","noRequests":"Brak zgłoszeń.","colName":"Imię","colStatus":"Status","colAction":"Działanie","approved":"Zatwierdzono","rejected":"Odrzucono","waiting":"Oczekuje","accessOpen":"Dostęp otwarty","approve":"Zatwierdź i zezwól na logowanie","reject":"Odrzuć","delete":"Usuń","deleteCurrent":"Nie można usunąć bieżącego konta","deleteAccount":"Usuń konto i zgłoszenie","confirmDelete":"Usunąć konto {email}?\\n\\nUżytkownik straci dostęp. Jego konto i zgłoszenie zostaną trwale usunięte.","deleteError":"Nie udało się usunąć użytkownika: {details}","accessError":"Nie udało się zmienić dostępu: {details}","requests":"Zgłoszenia","accessRequests":"Zgłoszenia o dostęp","close":"Zamknij","requestsError":"Nie udało się załadować zgłoszeń: {details}","partReports":"Zgłoszenia o częściach","reportsCount":"Zgłoszenia o częściach ({count})","reportsError":"Nie udało się załadować zgłoszeń: {details}","noReports":"Brak nowych zgłoszeń.","location":"Lokalizacja","dbDate":"Data w bazie","description":"Opis","reportedBy":"Zgłosił","workerReported":"Pracownik zgłosił: brak części","worker":"Pracownik","reportLocation":"lokalizacja","deleteReportError":"Nie udało się usunąć zgłoszenia: {details}","emailExists":"Konto z tym adresem e-mail już istnieje. Zaloguj się lub użyj odzyskiwania hasła.","weakPassword":"Hasło nie spełnia wymagań usługi. Użyj dłuższego hasła i spróbuj ponownie.","rateLimit":"Zbyt wiele prób rejestracji. Poczekaj i spróbuj ponownie później.","signupDisabled":"Rejestracja jest obecnie wyłączona w ustawieniach strony. Skontaktuj się z administratorem.","signupFailed":"Rejestracja nie powiodła się: {details}","signupSuccess":"Zgłoszenie utworzono. Potwierdzenie e-mail nie jest wymagane. Po zatwierdzeniu przez administratora zaloguj się tym adresem e-mail i hasłem.","unconfirmed":"Najpierw potwierdź e-mail za pomocą linku z wiadomości. Jeśli jej nie ma, wyślij ją ponownie.","loginFailed":"Nie udało się zalogować. Sprawdź e-mail i hasło.","network":"Brak połączenia z usługą logowania. Sprawdź internet i spróbuj ponownie.","accessCheck":"Nie udało się sprawdzić dostępu do strony. Odśwież stronę i spróbuj ponownie.","rejectedMessage":"Zgłoszenie dostępu zostało odrzucone.","pendingMessage":"Zgłoszenie zostało utworzone. Poczekaj na zatwierdzenie administratora. Potwierdzenie e-mail nie jest wymagane.","startupError":"Nie udało się uruchomić strony. Odśwież stronę i spróbuj ponownie.","sessionError":"Nie udało się sprawdzić sesji. Odśwież stronę i spróbuj ponownie.","chooseLanguage":"Wybierz język","genericError":"nieznany błąd"}};
function tr(key, vars = {}) {
  const lang = getLang();
  let value = AUTH_TEXT[lang]?.[key] ?? AUTH_TEXT.en[key] ?? key;
  for (const [name, replacement] of Object.entries(vars)) value = value.split('{' + name + '}').join(String(replacement));
  value = value.split('\\n').join('\n');
  return value;
}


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
resendButton.textContent = tr('resend');
resendButton.hidden = true;
message.insertAdjacentElement('afterend', resendButton);
resendButton.addEventListener('click', async () => {
  const email = emailInput.value.trim().toLowerCase();
  if (!email) {
    message.textContent = tr('emailRequired');
    emailInput.focus();
    return;
  }
  resendButton.disabled = true;
  message.textContent = tr('sending');
  message.style.color = '#cbd5e1';
  try {
    const { error } = await client.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: window.location.origin + window.location.pathname }
    });
    if (error) throw error;
    message.textContent = tr('sent');
    message.style.color = '#86efac';
  } catch (error) {
    message.textContent = tr('sendError');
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
  .auth-card .auth-languages { display:flex; justify-content:flex-end; gap:6px; margin:-4px 0 2px; }
  .auth-card .auth-languages button { margin:0; padding:6px 9px; background:#334155; font-size:.75rem; }
  .auth-card .auth-languages button.selected { background:#4f46e5; }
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
  submit.textContent = signup ? tr('create') : tr('login');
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
  button.textContent = tr('logout');
  button.addEventListener('click', async () => {
    button.disabled = true;
    const { error } = await client.auth.signOut();
    if (error) {
      button.disabled = false;
      window.alert(tr('logoutError', { details: error.message }));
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
    host.textContent = tr('noRequests');
    return;
  }

  const table = document.createElement('table');
  const head = document.createElement('thead');
  head.innerHTML = '<tr><th>' + tr('colName') + '</th><th>Email</th><th>' + tr('colStatus') + '</th><th>' + tr('colAction') + '</th></tr>';
  table.appendChild(head);
  const body = document.createElement('tbody');

  data.forEach((row) => {
    const rowEl = document.createElement('tr');
    const name = document.createElement('td');
    name.textContent = row.requested_name || '—';
    const email = document.createElement('td');
    email.textContent = row.email;
    const status = document.createElement('td');
    status.textContent = row.status === 'approved' ? tr('approved') : row.status === 'rejected' ? tr('rejected') : tr('waiting');
    const actions = document.createElement('td');
    const approve = document.createElement('button');
    approve.type = 'button';
    const alreadyApproved = row.enabled && row.status === 'approved';
    approve.textContent = alreadyApproved ? tr('accessOpen') : tr('approve');
    approve.disabled = alreadyApproved;
    approve.addEventListener('click', () => updateAccess(row.email, true));
    const reject = document.createElement('button');
    reject.type = 'button';
    reject.textContent = tr('reject');
    reject.disabled = !row.enabled && row.status === 'rejected';
    reject.addEventListener('click', () => updateAccess(row.email, false));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = tr('delete');
    remove.className = 'auth-delete-access';
    remove.disabled = String(row.email || '').trim().toLowerCase() === currentEmail;
    remove.title = remove.disabled ? tr('deleteCurrent') : tr('deleteAccount');
    remove.addEventListener('click', () => deleteAccess(row.email));
    actions.append(approve, reject, remove);
    rowEl.append(name, email, status, actions);
    body.appendChild(rowEl);
  });

  table.appendChild(body);
  host.appendChild(table);
}

async function deleteAccess(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return;
  if (!window.confirm(
    tr('confirmDelete', { email: normalizedEmail })
  )) return;

  const { error } = await client.functions.invoke('delete-access', {
    body: { email: normalizedEmail }
  });
  if (error) {
    let details = error.message || tr('genericError');
    try {
      const response = error.context;
      const body = response && typeof response.json === 'function' ? await response.json() : null;
      if (body?.error) details = body.error;
    } catch (e) {}
    window.alert(tr('deleteError', { details }));
    return;
  }
  await refreshAdminRequests();
}

async function updateAccess(email, enabled) {
  const { error } = await client.functions.invoke('approve-access', {
    body: { email, enabled }
  });
  if (error) {
    let details = error.message || tr('genericError');
    try {
      const response = error.context;
      const body = response && typeof response.json === 'function' ? await response.json() : null;
      if (body?.error) details = body.error;
    } catch (e) {}
    window.alert(tr('accessError', { details }));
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
  adminButton.textContent = tr('requests');
  adminButton.addEventListener('click', async () => {
    adminDialog.style.display = 'grid';
    try {
      await refreshAdminRequests();
    } catch (error) {
      adminDialog.querySelector('[data-requests]').textContent = tr('requestsError', { details: error.message });
    }
  });

  adminDialog = document.createElement('div');
  adminDialog.className = 'auth-admin-overlay';
  adminDialog.style.display = 'none';
  adminDialog.innerHTML = '<section class="auth-admin-box"><div class="auth-admin-head"><h2>' + tr('accessRequests') + '</h2><button type="button" data-close>' + tr('close') + '</button></div><div data-requests></div></section>';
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
let partReportCount = 0;

const authLanguageHost = document.getElementById('authLanguage');
if (authLanguageHost) {
  authLanguageHost.replaceChildren();
  authLanguageHost.setAttribute('role', 'group');
  for (const [code, short, name] of [['uk', 'UA', 'Українська'], ['pl', 'PL', 'Polski'], ['en', 'EN', 'English']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.authLang = code;
    button.textContent = short;
    button.addEventListener('click', () => setLang(code));
    authLanguageHost.appendChild(button);
  }
}
function applyAuthLanguage() {
  const emailLabel = document.getElementById('authEmailLabel');
  const passwordLabel = document.getElementById('authPasswordLabel');
  if (nameLabel) nameLabel.textContent = tr('name');
  if (emailLabel) emailLabel.textContent = tr('email');
  if (passwordLabel) passwordLabel.textContent = tr('password');
  loginModeButton.textContent = tr('login');
  signupModeButton.textContent = tr('register');
  submit.textContent = mode === 'signup' ? tr('create') : tr('login');
  resendButton.textContent = tr('resend');
  if (authLanguageHost) {
    authLanguageHost.setAttribute('aria-label', tr('chooseLanguage'));
    authLanguageHost.querySelectorAll('[data-auth-lang]').forEach((button) => {
      const current = button.dataset.authLang === getLang();
      button.classList.toggle('selected', current);
      button.setAttribute('aria-pressed', String(current));
      button.setAttribute('aria-label', button.dataset.authLang === 'uk' ? 'Українська' : button.dataset.authLang === 'pl' ? 'Polski' : 'English');
    });
  }
  const logoutButton = document.getElementById('authLogout');
  if (logoutButton) logoutButton.textContent = tr('logout');
  if (adminButton) adminButton.textContent = tr('requests');
  if (adminDialog) {
    const heading = adminDialog.querySelector('.auth-admin-head h2');
    const close = adminDialog.querySelector('[data-close]');
    if (heading) heading.textContent = tr('accessRequests');
    if (close) close.textContent = tr('close');
    if (adminDialog.style.display !== 'none') void refreshAdminRequests();
  }
  if (partReportButton) partReportButton.textContent = partReportCount ? tr('reportsCount', { count: partReportCount }) : tr('partReports');
  if (gate && gate.style.display !== 'none') {
    gateMessage = '';
    if (message) message.textContent = '';
  }
  if (partReportDialog) {
    const heading = partReportDialog.querySelector('h2');
    const close = partReportDialog.querySelector('button');
    if (heading) heading.textContent = tr('partReports');
    if (close) close.textContent = tr('close');
    if (partReportDialog.style.display !== 'none') void refreshPartReports();
  }
}
onLangChange(() => applyAuthLanguage());
applyAuthLanguage();

async function refreshPartReports() {
  if (!partReportList) return;
  partReportList.replaceChildren();
  const { data, error } = await client.from('part_unavailable_reports')
    .select('id,panel_pn,pn,location,info,part_date,reported_by_name,reported_by_email,created_at')
    .eq('is_reviewed', false)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    partReportCount = 0;
    partReportButton.textContent = tr('partReports');
    partReportList.textContent = tr('reportsError', { details: error.message });
    return;
  }
  const reports = data || [];
  partReportCount = reports.length;
  partReportButton.textContent = reports.length ? tr('reportsCount', { count: reports.length }) : tr('partReports');
  if (!reports.length) {
    partReportList.textContent = tr('noReports');
    return;
  }
  reports.forEach((report) => {
    const item = document.createElement('article');
    item.className = 'part-report-item';
    item.style.cssText = 'padding:12px;margin:10px 0;border:1px solid #ffffff25;border-radius:9px;background:#0f172a';
    const title = document.createElement('strong');
    title.textContent = (report.panel_pn || 'Panel_pn') + (report.pn ? ' · PN ' + report.pn : '');
    const detail = document.createElement('p');
    detail.textContent = tr('location') + ': ' + (report.location || '—') + ' · ' + tr('dbDate') + ': ' + (report.part_date || '—');
    const info = document.createElement('p');
    info.textContent = tr('description') + ': ' + (report.info || '—');
    const worker = document.createElement('small');
    worker.textContent = tr('reportedBy') + ': ' + (report.reported_by_name || report.reported_by_email) + ' (' + report.reported_by_email + ') · ' + new Date(report.created_at).toLocaleString();
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = tr('delete');
    remove.style.cssText = 'display:block;margin-top:8px;background:#b91c1c;color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer';
    remove.addEventListener('click', async () => {
      remove.disabled = true;
      const { error: deleteError } = await client.from('part_unavailable_reports')
        .delete()
        .eq('id', report.id);
      if (deleteError) {
        remove.disabled = false;
        window.alert(tr('deleteReportError', { details: deleteError.message }));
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
  title.textContent = tr('workerReported');
  const detail = document.createElement('div');
  detail.textContent = (report.panel_pn || 'Panel_pn') +
    (report.pn ? ' · PN ' + report.pn : '') +
    ' · ' + tr('reportLocation') + ' ' + (report.location || '—');
  const worker = document.createElement('div');
  worker.textContent = (report.reported_by_name || report.reported_by_email || tr('worker')) +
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
  partReportButton.textContent = tr('partReports');
  partReportDialog = document.createElement('div');
  partReportDialog.style.cssText = 'position:fixed;inset:0;z-index:100001;display:none;place-items:center;padding:20px;background:#0009';
  const box = document.createElement('section');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.style.cssText = 'width:min(100%,760px);max-height:85vh;overflow:auto;padding:20px;border:1px solid #475569;border-radius:12px;background:#172033;color:#fff;box-shadow:0 20px 60px #0008';
  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px';
  const title = document.createElement('h2');
  title.textContent = tr('partReports');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = tr('close');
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
      showGate(tr('accessCheck'));
      return;
    }

    const access = data?.[0];
    if (!access?.enabled || access.status !== 'approved') {
      const reason = access?.status === 'rejected'
        ? tr('rejectedMessage')
        : tr('pendingMessage');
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
        showGate(tr('startupError'));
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
    showGate(tr('sessionError'));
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
          message.textContent = tr('emailExists');
        } else if (/password/i.test(reason)) {
          message.textContent = tr('weakPassword');
        } else if (/rate limit|too many requests/i.test(reason)) {
          message.textContent = tr('rateLimit');
        } else if (/signup.*disabled|signups not allowed/i.test(reason)) {
          message.textContent = tr('signupDisabled');
        } else {
          message.textContent = tr('signupFailed', { details: reason || (getLang() === 'uk' ? 'перевірте дані й спробуйте ще раз.' : getLang() === 'pl' ? 'sprawdź dane i spróbuj ponownie.' : 'check your details and try again.') });
        }
        return;
      }
      if (data.session) {
        await showSession(data.session);
      } else {
        message.textContent = tr('signupSuccess');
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
        message.textContent = tr('unconfirmed');
        resendButton.hidden = false;
      } else {
        message.textContent = tr('loginFailed');
      }
      return;
    }
    await showSession(data.session);
  } catch (error) {
    document.getElementById('authPassword').value = '';
    message.textContent = tr('network');
  } finally {
    submit.disabled = false;
  }
});

client.auth.onAuthStateChange((_event, session) => { void showSession(session); });
showGate();
client.auth.getSession().then(({ data, error }) => {
  if (error) {
    showGate(tr('sessionError'));
    return;
  }
  void showSession(data.session);
});
