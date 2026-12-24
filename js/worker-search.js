import { sb } from './core/supabase.js';

const client = sb();
const gate = document.getElementById('gate');
const app = document.getElementById('app');
const loginForm = document.getElementById('loginForm');
const fullNameInput = document.getElementById('fullName');
const nameLabel = document.getElementById('nameLabel');
const loginModeButton = document.getElementById('loginMode');
const signupModeButton = document.getElementById('signupMode');
const authSubmit = document.getElementById('authSubmit');
const gateMessage = document.getElementById('gateMessage');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('panelPn');
const searchMessage = document.getElementById('searchMessage');
const results = document.getElementById('results');
const photoSearchForm = document.getElementById('photoSearchForm');
const photoSerialInput = document.getElementById('photoSerial');
const photoMessage = document.getElementById('photoMessage');
const photoResults = document.getElementById('photoResults');
const photoCard = document.getElementById('photoCard');
const PHOTO_BUCKET = 'photos';
let authMode = 'login';
let canDownloadPhotos = false;
let currentAccessEmail = '';
let photoAccessPollRunning = false;
let pnBaseChannel = null;
let watchedPartNumber = '';
let language = localStorage.getItem('lcdr-search-language') === 'pl' ? 'pl' : 'uk';

const text = {
  uk: {
    title: 'Пошук деталей',
    loginHint: 'Увійдіть за схваленим обліковим записом LCDR HUB.',
    login: 'Вхід',
    register: 'Реєстрація',
    name: 'Ім’я',
    email: 'Електронна пошта @tpv-tech.com',
    password: 'Пароль',
    createAccount: 'Створити обліковий запис',
    logout: 'Вийти',
    searchLabel: 'PN або Panel_pn',
    searchPlaceholder: 'Введіть або відскануйте PN чи Panel_pn',
    find: 'Знайти',
    checkingAccess: 'Перевіряємо доступ…',
    accessCheckError: 'Не вдалося перевірити доступ. Спробуйте увійти ще раз.',
    rejected: 'Запит на доступ відхилено.',
    pending: 'Доступ буде відкрито після схвалення адміністратора.',
    signupError: 'Не вдалося створити обліковий запис. Перевірте дані й спробуйте ще раз.',
    signupRateLimit: 'Supabase тимчасово обмежив відправлення листів реєстрації. Акаунт і заявка не створені. Спробуйте пізніше або попросіть адміністратора налаштувати SMTP.',
    signupSuccess: 'Обліковий запис створено. Запит надіслано адміністратору. Після схвалення увійдіть із цією поштою та паролем.',
    loginError: 'Не вдалося увійти. Перевірте пошту й пароль.',
    networkError: 'Немає зв’язку зі службою входу. Перевірте інтернет і спробуйте ще раз.',
    sessionError: 'Не вдалося перевірити сеанс. Оновіть сторінку.',
    enterPanel: 'Введіть PN або Panel_pn.',
    searching: 'Шукаємо…',
    notFound: 'Збігів не знайдено.',
    found: 'Знайдено записів:',
    searchError: 'Помилка пошуку. Спробуйте ще раз.',
    date: 'Дата',
    location: 'Локація',
    pn: 'PN',
    description: 'Опис',
    photoTitle: 'Фото за серійним номером', photoSerial: 'Серійний номер', photoPlaceholder: 'Введіть або відскануйте серійний номер', photoFind: 'Знайти фото', photoSearching: 'Шукаємо фото…', photoNotFound: 'Фото для цього номера немає.', photoFound: 'Знайдено фото:', photoDownload: 'Завантажити й видалити', photoDownloading: 'Завантажуємо фото…', photoDownloaded: 'Фото завантажено та видалено зі сховища.', photoDownloadError: 'Не вдалося завантажити фото.', photoDeleteError: 'Фото завантажено, але не вдалося видалити його зі сховища. Повідомте адміністратора.', photoSearchError: 'Не вдалося знайти фото. Спробуйте ще раз.', photoNoAccess: 'Пошук фото для цього облікового запису вимкнений.', reportUnavailable: 'Повідомити: деталі немає', reportSending: 'Надсилаємо повідомлення…', reportSent: 'Повідомлення надіслано адміністратору.', reportError: 'Не вдалося надіслати повідомлення. Спробуйте ще раз.'
  },
  pl: {
    title: 'Wyszukiwanie części',
    loginHint: 'Zaloguj się zatwierdzonym kontem LCDR HUB.',
    login: 'Logowanie',
    register: 'Rejestracja',
    name: 'Imię',
    email: 'Adres e-mail @tpv-tech.com',
    password: 'Hasło',
    createAccount: 'Utwórz konto',
    logout: 'Wyloguj',
    searchLabel: 'PN lub Panel_pn',
    searchPlaceholder: 'Wpisz lub zeskanuj PN lub Panel_pn',
    find: 'Szukaj',
    checkingAccess: 'Sprawdzamy dostęp…',
    accessCheckError: 'Nie udało się sprawdzić dostępu. Zaloguj się ponownie.',
    rejected: 'Prośba o dostęp została odrzucona.',
    pending: 'Dostęp zostanie przyznany po zatwierdzeniu przez administratora.',
    signupError: 'Nie udało się utworzyć konta. Sprawdź dane i spróbuj ponownie.',
    signupRateLimit: 'Supabase tymczasowo ograniczył wysyłanie e-maili rejestracyjnych. Konto i prośba nie zostały utworzone. Spróbuj później lub poproś administratora o skonfigurowanie SMTP.',
    signupSuccess: 'Konto utworzone. Prośba została wysłana do administratora. Po zatwierdzeniu zaloguj się tym adresem e-mail i hasłem.',
    loginError: 'Nie udało się zalogować. Sprawdź adres e-mail i hasło.',
    networkError: 'Brak połączenia z usługą logowania. Sprawdź internet i spróbuj ponownie.',
    sessionError: 'Nie udało się sprawdzić sesji. Odśwież stronę.',
    enterPanel: 'Wpisz PN lub Panel_pn.',
    searching: 'Szukamy…',
    notFound: 'Nie znaleziono pasujących wyników.',
    found: 'Znalezione wpisy:',
    searchError: 'Błąd wyszukiwania. Spróbuj ponownie.',
    date: 'Data',
    location: 'Lokalizacja',
    pn: 'PN',
    description: 'Opis',
    photoTitle: 'Zdjęcia według numeru seryjnego', photoSerial: 'Numer seryjny', photoPlaceholder: 'Wpisz lub zeskanuj numer seryjny', photoFind: 'Znajdź zdjęcia', photoSearching: 'Szukamy zdjęć…', photoNotFound: 'Brak zdjęć dla tego numeru.', photoFound: 'Znalezione zdjęcia:', photoDownload: 'Pobierz i usuń', photoDownloading: 'Pobieranie zdjęcia…', photoDownloaded: 'Zdjęcie pobrano i usunięto z magazynu.', photoDownloadError: 'Nie udało się pobrać zdjęcia.', photoDeleteError: 'Zdjęcie pobrano, ale nie udało się usunąć go z magazynu. Powiadom administratora.', photoSearchError: 'Nie udało się wyszukać zdjęć. Spróbuj ponownie.', photoNoAccess: 'Wyszukiwanie zdjęć jest wyłączone dla tego konta.', reportUnavailable: 'Zgłoś: brak części', reportSending: 'Wysyłamy zgłoszenie…', reportSent: 'Zgłoszenie wysłano do administratora.', reportError: 'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.'
  }
};

const t = () => text[language];

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

function applyLanguage(nextLanguage) {
  language = nextLanguage === 'pl' ? 'pl' : 'uk';
  localStorage.setItem('lcdr-search-language', language);
  document.documentElement.lang = language;
  document.title = t().title + ' · LCDR HUB';
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n;
    if (t()[key]) element.textContent = t()[key];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
    const key = element.dataset.i18nPlaceholder;
    if (t()[key]) element.placeholder = t()[key];
  });
  document.getElementById('langUk').classList.toggle('selected', language === 'uk');
  document.getElementById('langPl').classList.toggle('selected', language === 'pl');
  document.getElementById('langUk').setAttribute('aria-pressed', String(language === 'uk'));
  document.getElementById('langPl').setAttribute('aria-pressed', String(language === 'pl'));
  authSubmit.textContent = authMode === 'signup' ? t().createAccount : t().login;
  gateMessage.textContent = '';
  searchMessage.textContent = '';
  photoMessage.textContent = '';
}

document.getElementById('langUk').addEventListener('click', () => applyLanguage('uk'));
document.getElementById('langPl').addEventListener('click', () => applyLanguage('pl'));

function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === 'signup';
  fullNameInput.hidden = !signup;
  nameLabel.hidden = !signup;
  fullNameInput.required = signup;
  authSubmit.textContent = signup ? t().createAccount : t().login;
  loginModeButton.classList.toggle('selected', !signup);
  signupModeButton.classList.toggle('selected', signup);
  gateMessage.textContent = '';
}

loginModeButton.addEventListener('click', () => setAuthMode('login'));
signupModeButton.addEventListener('click', () => setAuthMode('signup'));

function showGate(message = '') {
  currentAccessEmail = '';
  canDownloadPhotos = false;
  photoCard.hidden = true;
  photoResults.replaceChildren();
  photoMessage.textContent = '';
  gate.hidden = false;
  app.hidden = true;
  gateMessage.textContent = message;
}

async function showApp(session) {
  if (!session) {
    showGate();
    return;
  }
  gateMessage.textContent = t().checkingAccess;
  const email = String(session.user?.email || '').trim().toLowerCase();
  const { data, error } = await client.from('app_access')
    .select('enabled,status,can_download_photos')
    .eq('email', email)
    .maybeSingle();
  if (error) {
    await client.auth.signOut();
    showGate(t().accessCheckError);
    return;
  }
  if (!data?.enabled || data.status !== 'approved') {
    await client.auth.signOut();
    showGate(data?.status === 'rejected' ? t().rejected : t().pending);
    return;
  }
  currentAccessEmail = email;
  canDownloadPhotos = data.can_download_photos !== false;
  photoCard.hidden = !canDownloadPhotos;
  if (!canDownloadPhotos) { photoResults.replaceChildren(); photoMessage.textContent = ''; }
  gate.hidden = true;
  app.hidden = false;
  document.getElementById('signedInAs').textContent = email;
  searchInput.focus();
}


async function refreshPhotoAccess() {
  if (photoAccessPollRunning || app.hidden || !currentAccessEmail) return;
  photoAccessPollRunning = true;
  try {
    const { data, error } = await client.from('app_access')
      .select('enabled,status,can_download_photos')
      .eq('email', currentAccessEmail)
      .maybeSingle();
    if (error || !data || !data.enabled || data.status !== 'approved') return;
    const allowed = data.can_download_photos !== false;
    if (allowed === canDownloadPhotos) return;
    canDownloadPhotos = allowed;
    photoCard.hidden = !allowed;
    photoResults.replaceChildren();
    photoMessage.textContent = '';
    if (!allowed) photoSerialInput.value = '';
  } catch (error) {
    console.warn('Photo access refresh failed:', error);
  } finally {
    photoAccessPollRunning = false;
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = authSubmit;
  button.disabled = true;
  gateMessage.textContent = '';
  try {
    const email = document.getElementById('email').value.trim().toLowerCase();
    const password = document.getElementById('password').value;
    if (authMode === 'signup') {
      const fullName = fullNameInput.value.trim();
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      });
      document.getElementById('password').value = '';
      if (error) {
        const reason = String(error.code || '') + ' ' + String(error.message || '');
        gateMessage.textContent = /over_email_send_rate_limit|email rate limit exceeded|rate limit/i.test(reason)
          ? t().signupRateLimit
          : t().signupError;
        return;
      }
      if (data.session) {
        await showApp(data.session);
      } else {
        gateMessage.textContent = t().signupSuccess;
      }
      return;
    }
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    document.getElementById('password').value = '';
    if (error) {
      gateMessage.textContent = t().loginError;
      return;
    }
    await showApp(data.session);
  } catch {
    gateMessage.textContent = t().networkError;
  } finally {
    button.disabled = false;
  }
});

document.getElementById('logout').addEventListener('click', async () => {
  if (pnBaseChannel) { void client.removeChannel(pnBaseChannel); pnBaseChannel = null; watchedPanelPn = ''; }
  await client.auth.signOut();
  results.replaceChildren();
  photoResults.replaceChildren();
  photoMessage.textContent = '';
  canDownloadPhotos = false;
  photoCard.hidden = true;
  showGate();
});

function watchPanelPn(partNumber) {
  if (watchedPartNumber === partNumber && pnBaseChannel) return;
  if (pnBaseChannel) void client.removeChannel(pnBaseChannel);
  watchedPartNumber = partNumber;
  const refreshIfMatched = () => {
    if (searchInput.value.trim().toUpperCase() === partNumber) {
      window.setTimeout(() => searchForm.requestSubmit(), 0);
    }
  };
  pnBaseChannel = client.channel('worker-pn-base-' + Date.now())
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'pn_base',
      filter: 'panel_pn=eq.' + partNumber
    }, refreshIfMatched)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'pn_base',
      filter: 'pn=eq.' + partNumber
    }, refreshIfMatched)
    .subscribe();
}

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const partNumber = searchInput.value.trim().toUpperCase();
  if (!partNumber) {
    searchMessage.textContent = t().enterPanel;
    results.replaceChildren();
    return;
  }
  const button = searchForm.querySelector('button[type="submit"]');
  button.disabled = true;
  searchMessage.textContent = t().searching;
  results.replaceChildren();
  try {
    watchPanelPn(partNumber);
    const { data, error } = await client.from('pn_base')
      .select('id,panel_pn,data,pn,location,info')
      .or('panel_pn.ilike.' + partNumber + ',pn.ilike.' + partNumber)
      .order('data', { ascending: false })
      .order('id', { ascending: false });
    if (error) throw error;
    if (!data?.length) {
      searchMessage.textContent = t().notFound;
      return;
    }
    const normalizePartNumber = (value) => String(value || '').replace(/[\\s-]/g, '').toUpperCase();
    const searchKey = normalizePartNumber(partNumber);
    const isPnSearch = data.some((row) => normalizePartNumber(row.pn) === searchKey)
      && !data.some((row) => normalizePartNumber(row.panel_pn) === searchKey);
    const displayRows = isPnSearch
      ? [...new Map(data.map((row) => [
          [row.pn, row.data, row.location, row.info].map((value) => String(value || '').trim().toUpperCase()).join('|'),
          row
        ])).values()]
      : data;
    searchMessage.textContent = t().found + ' ' + displayRows.length;
    const dateLocale = language === 'uk' ? 'uk-UA' : 'pl-PL';
    results.innerHTML = displayRows.map((row, index) => {
      const locationState = String(row.location || '').trim().toLowerCase() === 'brak' ? 'location-brak' : (String(row.location || '').trim() ? 'location-ok' : 'location-empty');
      const date = row.data
        ? new Date(row.data + 'T00:00:00').toLocaleDateString(dateLocale)
        : '—';
      return `<article class="result-card ${locationState}">
        ${isPnSearch ? '' : `<h2>${esc(row.panel_pn || partNumber)}</h2>`}
        <dl>
          <div><dt>${t().date}</dt><dd>${esc(date)}</dd></div>
          <div><dt>${t().location}</dt><dd>${esc(row.location || '—')}</dd></div>
          <div><dt>${t().pn}</dt><dd>${esc(row.pn || '—')}</dd></div>
          <div><dt>${t().description}</dt><dd>${esc(row.info || '—')}</dd></div>
        </dl>
        <button type="button" class="report-part" data-report-index="${index}">${t().reportUnavailable}</button>
        <p class="report-status" role="status"></p>
      </article>`;
    }).join('');
    results.querySelectorAll('.report-part').forEach((reportButton) => {
      reportButton.addEventListener('click', async () => {
        if (reportButton.disabled) return;
        const row = data[Number(reportButton.dataset.reportIndex)];
        const status = reportButton.closest('.result-card')?.querySelector('.report-status');
        reportButton.disabled = true;
        reportButton.textContent = t().reportSending;
        if (status) status.textContent = '';
        const { error: reportError } = await client.from('part_unavailable_reports').insert({
          panel_pn: row.panel_pn || partNumber,
          pn_base_id: row.id,
          part_date: row.data,
          pn: row.pn,
          location: row.location,
          info: row.info
        });
        if (reportError) {
          reportButton.disabled = false;
          reportButton.textContent = t().reportUnavailable;
          if (status) status.textContent = t().reportError;
          console.error('Part unavailable report failed:', reportError);
          return;
        }
        reportButton.hidden = true;
        if (status) status.textContent = t().reportSent;
      });
    });
  } catch (error) {
    searchMessage.textContent = t().searchError;
    console.error('Part search failed:', error);
  } finally {
    button.disabled = false;
  }
});


function parsePhotoObject(name) {
  const match = /^([A-Z]+)__([A-Za-z0-9_-]+?)(?:__(\d+))?\.jpg$/i.exec(String(name || ''));
  if (!match) return null;
  return { serial: match[2].toUpperCase(), index: match[3] ? Number(match[3]) : 1 };
}

async function listPhotoObjects() {
  const bucket = client.storage.from(PHOTO_BUCKET);
  const files = [];
  let offset = 0;
  while (true) {
    const { data, error } = await bucket.list('', { limit: 1000, offset });
    if (error) throw error;
    const page = data || [];
    files.push(...page.filter((item) => item?.name));
    if (page.length < 1000) break;
    offset += page.length;
  }
  return files;
}

photoSearchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!canDownloadPhotos) { photoMessage.textContent = t().photoNoAccess; return; }
  const serial = photoSerialInput.value.trim().toUpperCase();
  photoResults.replaceChildren();
  if (!serial) { photoMessage.textContent = t().photoSerial; return; }
  const button = photoSearchForm.querySelector('button[type="submit"]');
  button.disabled = true;
  photoMessage.textContent = t().photoSearching;
  try {
    const files = await listPhotoObjects();
    const matches = files.map((file) => ({ file, parsed: parsePhotoObject(file.name) }))
      .filter((item) => item.parsed?.serial === serial)
      .sort((a, b) => a.parsed.index - b.parsed.index);
    if (!matches.length) { photoMessage.textContent = t().photoNotFound; return; }
    photoMessage.textContent = t().photoFound + ' ' + matches.length;
    for (const item of matches) {
      const row = document.createElement('article');
      row.className = 'photo-result';
      const label = document.createElement('strong');
      label.textContent = `${serial}_${item.parsed.index}.jpg`;
      const download = document.createElement('button');
      download.type = 'button';
      download.textContent = t().photoDownload;
      download.addEventListener('click', async () => {
        if (!canDownloadPhotos) { photoMessage.textContent = t().photoNoAccess; return; }
        download.disabled = true;
        photoMessage.textContent = t().photoDownloading;
        let fileDelivered = false;
        try {
          const { data, error } = await client.storage.from(PHOTO_BUCKET).download(item.file.name);
          if (error || !data) throw new Error('download');
          const url = URL.createObjectURL(data);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = label.textContent;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          fileDelivered = true;
          window.setTimeout(() => URL.revokeObjectURL(url), 60000);
          const { data: removed, error: removeError } = await client.storage.from(PHOTO_BUCKET).remove([item.file.name]);
          if (removeError || !removed?.length) throw new Error('delete');
          row.remove();
          photoMessage.textContent = t().photoDownloaded;
        } catch (error) {
          download.disabled = false;
          photoMessage.textContent = fileDelivered ? t().photoDeleteError : t().photoDownloadError;
        }
      });
      row.append(label, download);
      photoResults.append(row);
    }
  } catch (error) {
    console.error('Photo search failed:', error);
    photoMessage.textContent = t().photoSearchError;
  } finally {
    button.disabled = false;
  }
});

client.auth.onAuthStateChange((_event, session) => {
  window.setTimeout(() => { void showApp(session); }, 0);
});

applyLanguage(language);
window.setInterval(() => { void refreshPhotoAccess(); }, 2000);
client.auth.getSession().then(({ data, error }) => {
  if (error) showGate(t().sessionError);
  else void showApp(data.session);
});
