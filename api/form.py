"""/api/form — the website's form endpoint, a Vercel Python function (standard library only).

Ported from Priveo Santé's forms service (web-priveo-sante: api/form.py, docs/FORMS.md), which first ran
as a Vercel function too. Every form on the site posts here with a hidden `form` field naming it; a
submission becomes one email to the clinic, sent through Resend with the visitor as Reply-To. Nothing is
stored. Requirements and set-up: docs/FORMS.md.

What differs from Priveo's: only this site's two forms (contact, candidature), no newsletter; and since
there is no CMS or server in front, the sender and recipients come from environment variables and the
check that a post comes from this site's own pages is done here.

Environment (Vercel project settings, never in git):

    FORMS_MODE            live (default) | test | dry; any other value answers 503
                          test: the email is sent, its subject prefixed with [TEST]
                          dry:  nothing leaves the function and Turnstile is not asked; the log shows
                                where the email would go and the length of each field, never their
                                contents (previews, local tests)
    FORMS_FROM            the sender, as `Name <address@domain>`; the domain must be verified in Resend
    FORMS_TO              one to five recipients, comma-separated
    FORMS_TO_CONTACT, FORMS_TO_CANDIDATURE
                          optional recipients for one form, instead of FORMS_TO
    RESEND_API_KEY        sending-only key
    TURNSTILE_SECRET_KEY  Cloudflare Turnstile; required outside dry mode (the endpoint answers 503
                          without it rather than accept unchecked submissions)
    TURNSTILE_HOSTNAMES   hostnames a token may come from (comma-separated);
                          default: cliniquesantevoyage.com and www
    FORMS_ALLOWED_ORIGINS origins whose pages may post here (comma-separated); default: the same two
                          hostnames over https. The deployment's own Vercel addresses are always allowed.

Missing sender, recipients or keys answer 503 and send nothing: there is no fallback address.
Logs carry the form name and a result code, never a field value (Law 25).

Local entry point: `handle(method, headers, body, env)`; tests/forms/test_form.py uses it in dry mode.
"""
from __future__ import annotations

import base64
import email.parser
import email.policy
import html
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler

try:
    from zoneinfo import ZoneInfo
    CLINIC_TZ = ZoneInfo("America/Toronto")
except Exception:  # no tz database in the runtime: fall back to UTC
    CLINIC_TZ = timezone.utc

# ---------------------------------------------------------------- routing ---

FORMS = {"contact", "candidature"}

SITE_HOSTS = ("cliniquesantevoyage.com", "www.cliniquesantevoyage.com")
# The staff email's subject, per form; `clinic` and `job` have a default when the form leaves them empty.
SUBJECTS = {
    "contact": "[Site web] Contact — {clinic} — {name}",
    "candidature": "[Site web] Candidature — {job} — {name}",
}
SUBJECT_DEFAULTS = {"clinic": "Général", "job": "Candidature spontanée"}

# ------------------------------------------------------------------ limits ---

MAX_BODY = 4_400_000            # under Vercel's 4.5 MB request-body limit
MAX_FILES_TOTAL = 4 * 1024 * 1024
MAX_FILES = 2
MAX_FILENAME = 150
FILE_TYPES = {".pdf": "application/pdf", ".doc": "application/msword",
              ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
# How each accepted type starts: a file whose content doesn't match its extension is refused.
FILE_MAGIC = {".pdf": (b"%PDF-",), ".doc": (b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1",), ".docx": (b"PK\x03\x04",)}
MIN_FILL_SECONDS = 3
LIMITS = {"given-name": 100, "family-name": 100, "email": 320, "tel": 40, "message": 5000,
          "clinic": 100, "job": 200, "page": 300}
# An address Resend takes as Reply-To: no spaces, brackets, quotes, commas or semicolons.
EMAIL_RE = re.compile(r"^[^@\s<>()\[\],;:\"]+@[^@\s<>()\[\],;:\"]+\.[^@\s<>()\[\],;:\".]+$")
MODES = {"live", "test", "dry"}
# Outbound calls share the function's 15 s (vercel.json, maxDuration): Turnstile then Resend.
TIMEOUT_TURNSTILE = 4
TIMEOUT_RESEND = 8

# fields each form requires (consent is checked separately)
REQUIRED = {  # the same as the `required` fields of src/components/SiteForm.astro
    "contact": ["given-name", "family-name", "email", "tel", "clinic", "message"],
    "candidature": ["given-name", "family-name", "email", "tel", "job"],
}

LABELS = {  # staff email, in French (the clinic's working language)
    "given-name": "Prénom", "family-name": "Nom", "email": "Courriel", "tel": "Téléphone",
    "clinic": "Clinique", "job": "Poste", "message": "Message",
}
ORDER = ["job", "given-name", "family-name", "email", "tel", "clinic", "message"]
FORM_NAMES = {"contact": "Contact", "candidature": "Candidature"}


class Reject(Exception):
    """A request we refuse; `code` goes back to the page and into the log."""
    def __init__(self, code: str, status: int = 400):
        super().__init__(code)
        self.code, self.status = code, status


def log(form: str, code: str) -> None:
    print(f"[form] {form or '-'} {code}", file=sys.stderr)


# ----------------------------------------------------------------- parsing ---

def parse(headers: dict, body: bytes) -> tuple[dict, list]:
    """Form fields (str → str, last value wins) and uploaded files
    [(field, filename, content_type, bytes)] from a urlencoded or multipart body."""
    ctype = headers.get("content-type", "")
    if ctype.startswith("application/x-www-form-urlencoded"):
        pairs = urllib.parse.parse_qsl(body.decode("utf-8", "replace"), keep_blank_values=True)
        return {k: v for k, v in pairs}, []
    if not ctype.startswith("multipart/form-data"):
        raise Reject("bad_request")
    msg = email.parser.BytesParser(policy=email.policy.HTTP).parsebytes(
        b"Content-Type: " + ctype.encode("latin-1") + b"\r\n\r\n" + body)
    if not msg.is_multipart():
        raise Reject("bad_request")
    fields, files = {}, []
    for part in msg.iter_parts():
        name = part.get_param("name", header="content-disposition")
        if not name:
            continue
        filename = part.get_filename()
        payload = part.get_payload(decode=True) or b""
        if filename is not None:
            if payload:
                files.append((name, safe_filename(filename), part.get_content_type(), payload))
        else:
            fields[name] = payload.decode(part.get_content_charset() or "utf-8", "replace")
    return fields, files


def safe_filename(filename: str) -> str:
    """The name shown in the staff email and given to the attachment: last path
    segment (either separator), no control or format characters, whitespace
    collapsed, at most MAX_FILENAME characters with the extension kept."""
    name = filename.replace("\\", "/").rsplit("/", 1)[-1]
    name = "".join(c for c in name if unicodedata.category(c)[0] != "C")
    name = re.sub(r"\s+", " ", name).strip(" .")
    stem, ext = os.path.splitext(name)
    if len(name) > MAX_FILENAME:
        name = stem[: MAX_FILENAME - len(ext)].rstrip(" .") + ext
    return name


def clean(fields: dict) -> dict:
    out = {}
    for k, limit in LIMITS.items():
        v = (fields.get(k) or "").replace("\r\n", "\n").strip()
        if len(v) > limit:
            raise Reject("too_long")
        out[k] = v
    return out


# ------------------------------------------------------------------- spam ---

TURNSTILE_HOSTNAMES = ",".join(SITE_HOSTS)


def verify_turnstile(token: str, form: str, ip: str, env: dict) -> None:
    """Cloudflare Siteverify. A token is good for one submission, from the
    widget whose data-action is this form's key, on an approved hostname
    (never localhost in a deployed backend). Fails closed: a missing secret
    refuses the submission instead of skipping the check."""
    secret = env.get("TURNSTILE_SECRET_KEY")
    if not secret:
        raise Reject("captcha_not_configured", 503)
    if not token:
        raise Reject("captcha", 403)
    data = urllib.parse.urlencode({"secret": secret, "response": token, "remoteip": ip}).encode()
    try:
        res = post_json("https://challenges.cloudflare.com/turnstile/v0/siteverify", data,
                        {"Content-Type": "application/x-www-form-urlencoded"}, TIMEOUT_TURNSTILE)
    except Exception:
        raise Reject("captcha_unavailable", 502)
    hosts = {h.strip().lower() for h in (env.get("TURNSTILE_HOSTNAMES") or TURNSTILE_HOSTNAMES).split(",") if h.strip()}
    if not res.get("success"):
        codes = res.get("error-codes") or []
        raise Reject("captcha_secret" if "invalid-input-secret" in codes else "captcha", 403)
    if res.get("action") != form:
        raise Reject("captcha_action", 403)
    if (res.get("hostname") or "").lower() not in hosts:
        raise Reject("captcha_hostname", 403)


# ---------------------------------------------------------------- outbound ---

def post_json(url: str, data: bytes | None, headers: dict, timeout: float) -> dict:
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read()
    return json.loads(raw) if raw else {}


def send_email(msg: dict, env: dict) -> None:
    key = env.get("RESEND_API_KEY")
    if not key:
        raise Reject("not_configured", 503)
    try:
        post_json("https://api.resend.com/emails", json.dumps(msg).encode(),
                  {"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                   "User-Agent": "cliniquesantevoyage-website-forms"}, TIMEOUT_RESEND)
    except urllib.error.HTTPError as e:
        raise Reject(f"email_{e.code}", 502)
    except Exception:
        raise Reject("email_unavailable", 502)


# ---------------------------------------------------------------- delivery ---

ADDRESS = r"[^@\s<>,]+@[^@\s<>,]+\.[^@\s<>,]+"
SENDER_RE = re.compile(rf"^([^<>\r\n]{{1,120}}) <({ADDRESS})>$")


def email_options(form: str, f: dict, env: dict, test: bool) -> dict:
    """Sender, recipients and subject for one form, from the environment only: nothing a visitor posts
    can choose them. Incomplete or malformed settings refuse the submission (ValueError)."""
    sender = SENDER_RE.fullmatch((env.get("FORMS_FROM") or "").strip())
    raw = env.get("FORMS_TO_" + form.upper()) or env.get("FORMS_TO") or ""
    recipients = list(dict.fromkeys(a.strip() for a in raw.split(",") if a.strip()))
    if not sender or not 1 <= len(recipients) <= 5 or any(not re.fullmatch(ADDRESS, a) for a in recipients):
        raise ValueError("Missing or invalid delivery settings")
    values = {"name": f"{f['given-name']} {f['family-name']}".strip(),
              **{k: f[k] or default for k, default in SUBJECT_DEFAULTS.items()}}
    subject = re.sub(r"\s+", " ", SUBJECTS[form].format(**values)).strip()
    return {"from": f"{sender.group(1).strip()} <{sender.group(2)}>", "to": recipients,
            "subject": (("[TEST] " if test else "") + subject)[:998]}


def allowed_origin(origin: str, env: dict) -> bool:
    """Whether a browser on `origin` may post here: this site's own pages, the deployment's own Vercel
    addresses (set by Vercel, never taken from the request), and any origin listed in the settings."""
    listed = env.get("FORMS_ALLOWED_ORIGINS")
    allowed = ({o.strip().rstrip("/").lower() for o in listed.split(",") if o.strip()} if listed
               else {f"https://{h}" for h in SITE_HOSTS})
    for name in ("VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
        if env.get(name):
            allowed.add(f"https://{env[name].strip().lower()}")
    return origin.strip().lower() in allowed


# ------------------------------------------------------------------- email ---

def build_email(form: str, f: dict, lang: str, page: str, files: list, options: dict) -> dict:
    name = f"{f['given-name']} {f['family-name']}".strip()

    when = datetime.now(CLINIC_TZ).strftime("%Y-%m-%d %H:%M %Z")
    rows = [(LABELS[k], f[k]) for k in ORDER if f.get(k)]
    meta = [("Formulaire", FORM_NAMES[form]), ("Langue", "Anglais" if lang == "en" else "Français"),
            ("Page", page), ("Reçu le", when)]
    if files:
        meta.append(("Pièces jointes", ", ".join(fn for _, fn, _, _ in files)))

    text = "\n".join(f"{k} : {v}" if "\n" not in v else f"{k} :\n{v}" for k, v in rows)
    text += "\n\n—\n" + "\n".join(f"{k} : {v}" for k, v in meta)
    text += "\n\nRépondez à ce courriel pour écrire directement à la personne."

    def tr(k, v):
        return (f'<tr><td style="padding:6px 16px 6px 0;color:#828487;vertical-align:top;white-space:nowrap">{html.escape(k)}</td>'
                f'<td style="padding:6px 0;color:#1C3563;white-space:pre-wrap">{html.escape(v)}</td></tr>')
    body_html = (
        '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1C3563">'
        f'<p style="margin:0 0 12px;font-size:16px"><strong>{html.escape(FORM_NAMES[form])}</strong> — site web</p>'
        f'<table style="border-collapse:collapse">{"".join(tr(k, v) for k, v in rows)}</table>'
        '<hr style="border:0;border-top:1px solid #e3e3e3;margin:16px 0">'
        f'<table style="border-collapse:collapse;font-size:12px">{"".join(tr(k, v) for k, v in meta)}</table>'
        '<p style="margin:16px 0 0;font-size:12px;color:#828487">Répondez à ce courriel pour écrire directement à la personne.</p>'
        '</div>')

    msg = {**options, "reply_to": f["email"],
           "text": text, "html": body_html}
    if files:
        msg["attachments"] = [{"filename": fn, "content": base64.b64encode(data).decode()}
                              for _, fn, _, data in files]
    return msg


# ---------------------------------------------------------------- handler ---

def process(fields: dict, files: list, ip: str, referer: str, env: dict) -> tuple[str, bool]:
    """Return the form key and whether a live email provider accepted the request."""
    form = fields.get("form", "")
    if form not in FORMS:
        raise Reject("unknown_form")
    mode = (env.get("FORMS_MODE") or "live").strip().lower()
    if mode not in MODES:
        raise Reject("not_configured", 503)

    # spam: honeypot filled or submitted faster than a person can → accept silently. `_t` is how long the
    # page had the form open, in milliseconds, measured by the browser (src/scripts/forms.js): an elapsed
    # time, so a visitor's wrong clock doesn't matter.
    elapsed = fields.get("_t", "")
    too_fast = elapsed.isdigit() and int(elapsed) < MIN_FILL_SECONDS * 1000
    if fields.get("website") or too_fast:
        log(form, "spam_dropped")
        return form, False
    if mode != "dry":
        verify_turnstile(fields.get("cf-turnstile-response", ""), form, ip, env)

    f = clean(fields)
    lang = "en" if fields.get("lang") == "en" else "fr"
    page = f["page"] or urllib.parse.urlsplit(referer).path or "/"
    for k in REQUIRED[form]:
        if not f[k]:
            raise Reject("missing_" + k)
    if not EMAIL_RE.match(f["email"]):
        raise Reject("invalid_email")

    # The checked checkbox submits its displayed FR/EN text.
    # Require its exact field and a meaningful value; unrelated prefixed fields
    # and explicit false/unchecked values cannot stand in for consent.
    consent = fields.get("consent[]", "").strip()
    if not consent or consent.casefold() in {"false", "0", "no", "off", "null", "none", "undefined"}:
        raise Reject("missing_consent")
    if files and form != "candidature":
        raise Reject("files_not_allowed")
    if len(files) > MAX_FILES:
        raise Reject("too_many_files")
    if sum(len(d) for *_, d in files) > MAX_FILES_TOTAL:
        raise Reject("files_too_large", 413)
    for _, fn, _, data in files:
        ext = os.path.splitext(fn.lower())[1]
        if ext not in FILE_TYPES or not data.startswith(FILE_MAGIC[ext]):
            raise Reject("file_type")

    try:
        options = email_options(form, f, env, mode == "test")
    except ValueError:
        raise Reject("not_configured", 503)
    msg = build_email(form, f, lang, page, files, options)
    if mode == "dry":
        # Where it would go and how long each field is: enough to see a test submission arrive, without
        # putting what a person typed in the log (a preview can be reached by anyone with its address).
        preview = {"from": msg["from"], "to": msg["to"], "fields": {k: len(v) for k, v in f.items() if v},
                   "attachments": len(files)}
        print("[form] dry run — would send:\n" + json.dumps(preview, ensure_ascii=False, indent=2),
              file=sys.stderr)
    else:
        send_email(msg, env)
    return form, mode == "live"


def handle(method: str, headers: dict, body: bytes | None, env: dict | None = None) -> tuple[int, dict, bytes]:
    """Pure entry point: (status, headers, body). `headers` keys are lower-case;
    `body` is None when the request was too large to read."""
    env = dict(os.environ) if env is None else env
    wants_json = "application/json" in headers.get("accept", "")
    referer = headers.get("referer", "")
    form = ""
    try:
        if method != "POST":
            raise Reject("method_not_allowed", 405)
        # Browsers name the page's origin on every cross-site POST: only this site's pages may post.
        # A request with no Origin header is judged by the form and spam checks alone.
        origin = headers.get("origin")
        if origin is not None and not allowed_origin(origin, env):
            raise Reject("origin", 403)
        if body is None or len(body) > MAX_BODY:
            raise Reject("files_too_large", 413)
        fields, files = parse(headers, body)
        form = fields.get("form", "")
        ip = (headers.get("x-forwarded-for") or "").split(",")[0].strip()
        form, delivery_accepted = process(fields, files, ip, referer, env)
        log(form, "ok")
        status, payload = 200, {"ok": True, "delivery_accepted": delivery_accepted}
    except Reject as r:
        log(form, r.code)
        status, payload = r.status, {"ok": False, "error": r.code}
    except Exception as e:  # never echo the request
        log(form, "internal_" + type(e).__name__)
        status, payload = 500, {"ok": False, "error": "internal"}

    if wants_json:
        return status, {"Content-Type": "application/json", "Cache-Control": "no-store"}, \
            json.dumps(payload).encode()
    # A browser without JavaScript posted the form natively: send it back to the page (a path on this
    # site only, never `//other.host`). The form tells such visitors to call or write instead
    # (SiteForm.astro, <noscript>): without JavaScript there is no Turnstile token.
    back = urllib.parse.urlsplit(referer).path
    if not back.startswith("/") or back.startswith("//"):
        back = "/"
    return 303, {"Location": back, "Cache-Control": "no-store"}, b""


class handler(BaseHTTPRequestHandler):
    """The class Vercel's Python runtime looks for."""

    def _respond(self, method: str) -> None:
        try:
            length = max(0, int(self.headers.get("content-length") or 0))
        except ValueError:
            length = 0
        body = None if length > MAX_BODY else (self.rfile.read(length) if length else b"")
        headers = {k.lower(): v for k, v in self.headers.items()}
        status, out_headers, out = handle(method, headers, body)
        self.send_response(status)
        for k, v in out_headers.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(out)

    def do_POST(self):
        self._respond("POST")

    def do_GET(self):
        self._respond("GET")

    def log_message(self, *args):  # keep request lines (and query strings) out of the logs
        pass
