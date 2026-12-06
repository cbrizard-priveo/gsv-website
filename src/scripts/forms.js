// Website forms → /api/form/ (docs/FORMS.md). Ported from Priveo's form script (web-priveo-sante:
// components/shell/assets/js/forms.js, then site/src/components/islands/SiteForm.vue).
//
// Progressive enhancement over src/components/SiteForm.astro. For every form[data-pv-form] this script:
// - validates the fields and shows each error under its field, in the page's language (the field's
//   data-error-message);
// - posts the form with fetch, locking the button while it is in flight;
// - confirms with a floating notification and reports failures the same way (an error stays until closed);
// - adds the page language, path and how long the form has been open, and loads Cloudflare Turnstile on the first
//   interaction with a form that has a widget (waiting for its token before sending; on localhost the
//   widget runs on Cloudflare's always-pass test key, since the real one serves only its registered hostnames);
// - keeps the list of picked files: at most two, 4 MB each and in total, picked in one or several goes.
// - shows the endpoint's refusal of one field (missing_*, invalid_email, file_type) under that field.
// Without JavaScript the form can't pass Turnstile: SiteForm.astro tells those visitors to call or write
// instead. Messages come from the form's data-msg-* attributes.

const SEL = 'form[data-pv-form]';
const MAX_FILES_TOTAL = 4 * 1024 * 1024;
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const MAX_FILES = 2;
const FILE_EXT = /\.(pdf|docx?)$/i;
const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
const ICON_OK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_ERR = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>';
const SPINNER = '<svg class="pv-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.56"/></svg>';
// What the analytics event calls each form. No submission contents or page URLs go in it.
const FORM_TYPES = { contact: 'contact', candidature: 'application' };

const msg = (form, key) => form.getAttribute(`data-msg-${key}`) || '';
const lang = () => ((document.documentElement.lang || 'fr').slice(0, 2) === 'en' ? 'en' : 'fr');
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));

function hidden(form, name, value) {
  let el = form.querySelector(`input[type="hidden"][name="${name}"]`);
  if (!el) {
    el = document.createElement('input');
    el.type = 'hidden';
    el.name = name;
    form.appendChild(el);
  }
  el.value = value;
}
// The endpoint drops a form sent less than 3 s after it opened. It gets the elapsed time, measured here,
// rather than a timestamp, so a device whose clock is off doesn't count as a robot.
function stamp(form) {
  hidden(form, 'lang', lang());
  hidden(form, 'page', location.pathname);
  form._pvOpened = Date.now();
}

/* ---------- notifications ---------- */

let toastTimer;
function closeToast() {
  clearTimeout(toastTimer);
  document.querySelectorAll('.pv-toast:not(.is-out)').forEach((t) => {
    t.classList.remove('is-in');
    t.classList.add('is-out'); // slides back out to the right, then goes
    setTimeout(() => t.remove(), 700);
  });
}
function toast(kind, title, text, closeLabel) {
  closeToast();
  // Top right, just under the fixed header; the chat launcher owns the bottom right.
  const header = document.getElementById('site-header');
  const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 80;
  const t = document.createElement('div');
  t.className = `pv-toast pv-toast--${kind}`;
  t.style.setProperty('--pv-toast-top', `${top + 12}px`);
  t.setAttribute('role', kind === 'ok' ? 'status' : 'alert');
  t.innerHTML = `<span class="pv-toast__icon">${kind === 'ok' ? ICON_OK : ICON_ERR}</span><div class="pv-toast__body"><strong></strong><span></span></div><button type="button" class="pv-toast__close">×</button>`;
  t.querySelector('strong').textContent = title;
  t.querySelector('.pv-toast__body span').textContent = text;
  const close = t.querySelector('.pv-toast__close');
  close.setAttribute('aria-label', closeLabel || 'Fermer');
  close.addEventListener('click', closeToast);
  document.body.appendChild(t);
  t.getBoundingClientRect(); // commit the off-screen start before sliding in
  requestAnimationFrame(() => t.classList.add('is-in'));
  if (kind === 'ok') {
    // Success leaves after 8 s, paused while hovered or focused.
    const arm = () => {
      clearTimeout(toastTimer);
      toastTimer = setTimeout(closeToast, 8000);
    };
    t.addEventListener('mouseenter', () => clearTimeout(toastTimer));
    t.addEventListener('focusin', () => clearTimeout(toastTimer));
    t.addEventListener('mouseleave', arm);
    arm();
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeToast();
});

/* ---------- validation ---------- */

const groupOf = (el) => el.closest('.form-group') || el.parentElement;
function setError(el, text) {
  const g = groupOf(el);
  g.classList.add('pv-invalid');
  let p = g.querySelector('.pv-field-error');
  if (!p) {
    p = document.createElement('p');
    p.className = 'pv-field-error';
    p.id = `${el.id || el.name}-error`;
    g.appendChild(p);
  }
  p.innerHTML = ICON_ERR;
  p.appendChild(document.createTextNode(text));
  el.setAttribute('aria-invalid', 'true');
  el.setAttribute('aria-describedby', p.id);
}
function clearError(el) {
  const g = groupOf(el);
  g.classList.remove('pv-invalid');
  g.querySelector('.pv-field-error')?.remove();
  el.removeAttribute('aria-invalid');
  el.removeAttribute('aria-describedby');
}
function fileProblem(form, el) {
  let total = 0;
  for (const f of el.files) {
    if (!FILE_EXT.test(f.name)) return el.getAttribute('data-error-message');
    total += f.size;
  }
  return total > MAX_FILES_TOTAL ? msg(form, 'file-size') : '';
}
function checkField(form, el) {
  let problem = '';
  if (el.type === 'file') problem = fileProblem(form, el);
  else if (el.type === 'checkbox') {
    if (el.required && !el.checked) problem = el.getAttribute('data-error-message') || el.validationMessage;
  } else {
    if (el.value && el.value !== el.value.trim()) el.value = el.value.trim();
    if (!el.checkValidity()) problem = el.getAttribute('data-error-message') || el.validationMessage;
  }
  if (problem) setError(el, problem);
  else clearError(el);
  return !problem;
}
const fields = (form) => form.querySelectorAll('input:not([type="hidden"]):not([name="website"]), textarea, select');
function validate(form) {
  let first = null;
  fields(form).forEach((el) => {
    if (!checkField(form, el) && !first) first = el;
  });
  form.classList.add('pv-checked');
  if (first) {
    first.focus({ preventScroll: true });
    groupOf(first).scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  return !first;
}
// Once a submit has failed validation, fields re-check as they are corrected.
function recheck(e) {
  const el = e.target;
  const form = el.form;
  if (!form || !form.matches(SEL) || !form.classList.contains('pv-checked')) return;
  if (el.type === 'hidden' || el.type === 'file' || el.name === 'website') return; // files re-check after their merge
  checkField(form, el);
}
document.addEventListener('input', recheck, true);
document.addEventListener('change', recheck, true);

/* ---------- files ----------
   The input only holds the last pick, so the kept files live in el._pvFiles and are written back to the
   input after every change: the files shown are the files sent. A file over 4 MB, or one beyond the
   second, is refused in a red row that can be dismissed. */

function syncFiles(el) {
  if (typeof DataTransfer === 'undefined') return;
  const dt = new DataTransfer();
  el._pvFiles.forEach((f) => dt.items.add(f));
  el.files = dt.files;
}
function fileRow(form, el, file, refused) {
  const row = document.createElement('div');
  row.className = `site-form__file${refused ? ' site-form__file--refused' : ''}`;
  if (refused) row.setAttribute('role', 'alert');
  const text = document.createElement('span');
  text.textContent = refused || file.name;
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'site-form__file-remove';
  remove.textContent = refused ? '×' : el.getAttribute('data-label-remove') || 'Retirer';
  if (refused) remove.setAttribute('aria-label', msg(form, 'close'));
  remove.addEventListener('click', () => {
    row.remove();
    if (refused) return;
    el._pvFiles = el._pvFiles.filter((f) => f !== file);
    syncFiles(el);
    if (form.classList.contains('pv-checked')) checkField(form, el);
  });
  row.append(text, remove);
  groupOf(el).querySelector('.site-form__files').prepend(row);
}
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.type !== 'file' || !el.form || !el.form.matches(SEL)) return;
  const form = el.form;
  el._pvFiles = el._pvFiles || [];
  for (const f of Array.from(el.files)) {
    if (el._pvFiles.some((x) => x.name === f.name && x.size === f.size)) continue;
    let refused = '';
    if (el._pvFiles.length >= MAX_FILES) refused = el.getAttribute('data-msg-refused-limit');
    if (f.size > MAX_FILE_SIZE) refused = el.getAttribute('data-msg-refused-size');
    if (refused) fileRow(form, el, f, fill(refused, { file: f.name }));
    else {
      el._pvFiles.push(f);
      fileRow(form, el, f);
    }
  }
  syncFiles(el);
  if (form.classList.contains('pv-checked')) checkField(form, el);
});
function resetFiles(form) {
  form.querySelectorAll('input[type="file"]').forEach((el) => {
    el._pvFiles = [];
  });
  form.querySelectorAll('.site-form__file').forEach((row) => row.remove());
}

/* ---------- sending ---------- */

function lock(form, on) {
  const btn = form.querySelector('button[type="submit"]');
  const label = btn?.querySelector('.text');
  if (!btn || !label) return;
  btn.disabled = on;
  btn.classList.toggle('pv-busy', on);
  if (on) {
    label.setAttribute('data-pv-label', label.textContent);
    label.innerHTML = SPINNER;
    label.appendChild(document.createTextNode(msg(form, 'sending')));
  } else if (label.hasAttribute('data-pv-label')) {
    label.textContent = label.getAttribute('data-pv-label');
    label.removeAttribute('data-pv-label');
  }
  form.setAttribute('aria-busy', on ? 'true' : 'false');
}

function resetWidget(form) {
  turnstileFailed = false; // a fresh widget gets a fresh chance
  if (window.turnstile)
    try {
      window.turnstile.reset(form.querySelector('.cf-turnstile'));
    } catch {
      /* widget gone */
    }
}

// One event for a message the email provider accepted, into a data layer that already exists: this
// never loads a tag or grants consent.
function track(form, body) {
  const type = FORM_TYPES[form.getAttribute('data-pv-form')];
  if (body.delivery_accepted !== true || !type || !Array.isArray(window.dataLayer)) return;
  try {
    window.dataLayer.push({ event: 'form_success', form_type: type, site_variant: 'astro', language: lang() });
  } catch {
    /* Analytics must not interrupt the visitor's confirmation. */
  }
}

function succeeded(form) {
  toast('ok', msg(form, 'sent-title'), msg(form, 'sent-text'), msg(form, 'close'));
  form.reset();
  resetFiles(form);
  form.classList.remove('pv-checked');
  fields(form).forEach(clearError);
  resetWidget(form);
  stamp(form);
}

// The field a refusal is about: missing_<name>, invalid_email, file_type.
function refusedField(form, code) {
  const name = code === 'invalid_email' ? 'email' : code === 'file_type' ? 'attachments' : /^missing_/.test(code || '') ? code.slice(8).replace('consent', 'consent[]') : '';
  return name ? form.querySelector(`[name="${name}"]`) : null;
}

function failed(form, code) {
  const field = refusedField(form, code);
  if (field) {
    // The visitor can fix it: say so under the field, as the browser-side check would have.
    setError(field, field.getAttribute('data-error-message') || msg(form, 'error-text'));
    form.classList.add('pv-checked');
    field.focus({ preventScroll: true });
    groupOf(field).scrollIntoView({ block: 'center', behavior: 'smooth' });
    resetWidget(form);
    return;
  }
  let text = msg(form, 'error-text');
  // captcha, captcha_action, captcha_hostname: the visitor can retry after a reload; the other captcha
  // codes are ours, so they get the general text, as does a page built without the widget.
  if (/^captcha(_action|_hostname)?$/.test(code || '') && form.querySelector('.cf-turnstile')) text = msg(form, 'captcha');
  else if (code === 'files_too_large') text = msg(form, 'file-size');
  toast('err', msg(form, 'error-title'), text, msg(form, 'close'));
  resetWidget(form);
}

document.addEventListener(
  'submit',
  async (e) => {
    const form = e.target;
    if (!form.matches?.(SEL)) return;
    e.preventDefault();
    if (form.getAttribute('aria-busy') === 'true') return;
    if (!validate(form)) return;
    lock(form, true);
    try {
      await turnstileToken(form);
      hidden(form, '_t', String(Date.now() - form._pvOpened));
      const res = await fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, credentials: 'same-origin' });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        track(form, body);
        succeeded(form);
      } else failed(form, body.error);
    } catch {
      failed(form, 'network');
    } finally {
      lock(form, false);
    }
  },
  true,
);

/* ---------- Turnstile ---------- */

// Resolves once the widget has put its token in the form (it normally has by the time a person reaches
// « Envoyer »). If the widget reported an error (e.g. hostname not registered) or 10 s pass, the form is
// sent anyway and the endpoint decides.
let turnstileFailed = false;
window.pvTurnstileError = () => {
  turnstileFailed = true;
  return true;
};
// The widget's row stays out of the layout until Cloudflare asks for a click; then it takes its place.
window.pvTurnstileInteractive = () => {
  document.querySelectorAll(`${SEL} .pv-captcha`).forEach((c) => c.classList.add('is-interactive'));
};
function turnstileToken(form) {
  if (!form.querySelector('.cf-turnstile')) return Promise.resolve();
  loadTurnstile();
  return new Promise((resolve) => {
    const t0 = Date.now();
    (function poll() {
      const input = form.querySelector('[name="cf-turnstile-response"]');
      if (input?.value || turnstileFailed || Date.now() - t0 > 10000) resolve();
      else setTimeout(poll, 150);
    })();
  });
}
function loadTurnstile() {
  if (window.turnstile || document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]')) return;
  const s = document.createElement('script');
  s.src = TURNSTILE_SCRIPT;
  s.async = true;
  s.defer = true;
  document.head.appendChild(s);
}

/* ---------- start ---------- */

document.querySelectorAll(SEL).forEach((form) => {
  stamp(form);
  const widget = form.querySelector('.cf-turnstile');
  if (!widget) return;
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) widget.setAttribute('data-sitekey', '1x00000000000000000000AA');
  // Turnstile loads on the first interaction with the form, so a page that is only read does not load
  // the challenge; turnstileToken() waits for it on submit.
  for (const type of ['focusin', 'pointerdown', 'input']) form.addEventListener(type, loadTurnstile, { once: true, passive: true });
});
