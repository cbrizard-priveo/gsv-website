# Website forms

The site has two forms: **Contact** (`/contact/`, `/en/contact/`) and **Careers** (`/carriere/`, `/en/career/`). Both work the same way as on the Priveo site (web-priveo-sante): the page posts to `/api/form/`, a small function checks the submission and sends **one email to the clinic**. Nothing is stored, and the logs hold only the form's name and a result code, never what the person typed.

## What happens to a submission

1. The browser checks the fields and shows any error under the field (`src/scripts/forms.js`). The forms need JavaScript (Cloudflare Turnstile does); without it, the page shows the clinic's phone number and email instead.
2. The form posts to `/api/form/`, which `vercel.json` routes to the function in `api/form.py`.
3. The function refuses or silently drops what isn't a real person on this site:
   - a post from a page on another site (Origin check);
   - a filled trap field, or a form sent less than 3 seconds after the page opened, as timed by the browser (accepted without sending);
   - a failed Cloudflare Turnstile check;
   - a missing required field, an invalid email, or consent not given. These are the same checks the browser makes, and a refusal shows under the field;
   - a file that isn't a real PDF, DOC or DOCX (its content is checked, not only its name).
4. It sends the email through Resend. Reply-To is the visitor's address, so the clinic answers by replying. The Turnstile check gets 4 seconds and Resend 8, inside the function's 15-second limit (`vercel.json`).

Careers accepts up to 2 files (PDF, DOC, DOCX), 4 MB in total, attached to the email.

## Settings

Set these in Vercel (Project → Settings → Environment Variables). None of them belongs in the repository.

| Variable | Needed | What it is |
| --- | --- | --- |
| `RESEND_API_KEY` | live, test | Resend key, sending access only |
| `FORMS_FROM` | always | Sender, written `Name <address@domain>`. The domain must be verified in Resend |
| `FORMS_TO` | always | Who receives the emails: 1 to 5 addresses, separated by commas |
| `FORMS_TO_CONTACT`, `FORMS_TO_CANDIDATURE` | optional | Different recipients for one form, instead of `FORMS_TO` |
| `TURNSTILE_SECRET_KEY` | live, test | Cloudflare Turnstile secret key |
| `PUBLIC_TURNSTILE_SITEKEY` | live, test | Cloudflare Turnstile site key. Read **when the site is built**: redeploy after changing it |
| `FORMS_MODE` | optional | `live` (default), `test` or `dry`, see below. Any other value sends nothing (`not_configured`) |
| `TURNSTILE_HOSTNAMES` | optional | Hostnames a Turnstile token may come from. Default: the production domain, with and without `www` |
| `FORMS_ALLOWED_ORIGINS` | optional | Origins whose pages may post. Default: the production domain; the deployment's own Vercel addresses are always allowed |

The Turnstile widget must list every hostname the forms run on, in Cloudflare and in `TURNSTILE_HOSTNAMES`.

### Modes

- `live`: sends the email.
- `test`: sends it with `[TEST]` at the start of the subject. Use it with a test recipient in `FORMS_TO`.
- `dry`: sends nothing and skips Turnstile; the function's log shows where the email would have gone and the length of each field, not their contents. This is the mode for preview deployments. It still needs `FORMS_FROM` and `FORMS_TO`. The visitor sees the usual confirmation, so don't leave a deployment real visitors use in `dry`.

If a required setting is missing, the form tells the visitor the message couldn't be sent and gives the clinic's phone number and email; the function's log shows `not_configured`.

## Changing things

- Wording (labels, errors, confirmation, consent sentence): `src/data/forms.ts`.
- Fields and markup: `src/components/SiteForm.astro`. A new field also needs its name in `api/form.py`: in `LIMITS` (longest value accepted), `LABELS` and `ORDER` (how it shows in the email), and `REQUIRED` if it is mandatory (keep `REQUIRED` and the fields marked `required` in `SiteForm.astro` the same).
- Look: `src/styles/forms.css`.
- Email subject and layout: `api/form.py`.

`api/form.py` must stay a single file: Vercel turns every `.py` file in `api/` into its own function.

## Testing

```bash
python3 -m unittest discover -s tests/forms -v
```

The tests run the function in `dry` mode, without the network. `astro dev` doesn't run the function: to try the forms in a browser, deploy a preview with `FORMS_MODE=dry` and read the function's log.
