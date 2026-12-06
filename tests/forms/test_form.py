"""Tests for the form endpoint (api/form.py), run in dry mode: nothing is sent anywhere.

    python3 -m unittest discover -s tests/forms -v
"""
import contextlib
import io
import json
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "api"))
import form as endpoint  # noqa: E402

ENV = {
    "FORMS_MODE": "dry",
    "FORMS_FROM": "Site web <no-reply@example.test>",
    "FORMS_TO": "clinic@example.test",
}
ORIGIN = "https://cliniquesantevoyage.com"
BOUNDARY = "----testboundary"


def fields(**over):
    base = {
        "form": "contact", "lang": "fr", "page": "/contact/", "_t": "10000",
        "given-name": "Ada", "family-name": "Lovelace", "email": "ada@example.test", "tel": "514 555-0100",
        "clinic": "Laval", "message": "Bonjour", "consent[]": "J'accepte", "website": "",
    }
    base.update(over)
    return {k: v for k, v in base.items() if v is not None}


def application(**over):
    return fields(**{"form": "candidature", "clinic": None, "message": "", "job": "Infirmier(ère) technicien(ne)", **over})


def dry_log(log):
    return json.loads(log.split("would send:\n", 1)[1].rsplit("[form]", 1)[0])


def multipart(data, files=()):
    parts = []
    for name, value in data.items():
        parts.append(f'--{BOUNDARY}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    for name, filename, content in files:
        parts.append(f'--{BOUNDARY}\r\nContent-Disposition: form-data; name="{name}"; filename="{filename}"\r\n'
                     f"Content-Type: application/octet-stream\r\n\r\n".encode() + content + b"\r\n")
    return b"".join(parts) + f"--{BOUNDARY}--\r\n".encode()


def post(data, files=(), env=None, origin=ORIGIN, accept="application/json"):
    headers = {"content-type": f"multipart/form-data; boundary={BOUNDARY}", "referer": ORIGIN + "/contact/"}
    if origin is not None:
        headers["origin"] = origin
    if accept:
        headers["accept"] = accept
    log = io.StringIO()
    with contextlib.redirect_stderr(log):
        status, out_headers, body = endpoint.handle("POST", headers, multipart(data, files), dict(ENV if env is None else env))
    return status, out_headers, (json.loads(body) if body else {}), log.getvalue()


class FormEndpoint(unittest.TestCase):
    def test_contact_is_accepted_and_addressed_from_the_settings(self):
        status, _, body, log = post(fields())
        self.assertEqual((status, body), (200, {"ok": True, "delivery_accepted": False}))
        sent = dry_log(log)
        self.assertEqual(sent["to"], ["clinic@example.test"])
        self.assertEqual(sent["from"], "Site web <no-reply@example.test>")
        f = endpoint.clean(fields())
        msg = endpoint.build_email("contact", f, "fr", "/contact/", [], endpoint.email_options("contact", f, ENV, False))
        self.assertEqual(msg["reply_to"], "ada@example.test")
        self.assertEqual(msg["subject"], "[Site web] Contact — Laval — Ada Lovelace")

    def test_dry_mode_logs_no_field_values(self):
        _, _, body, log = post(fields(email="secret@example.test", message="secret message", **{"given-name": "Secret"}))
        self.assertTrue(body["ok"])
        self.assertNotIn("secret", log.lower())
        self.assertEqual(dry_log(log)["fields"]["message"], len("secret message"))

    def test_a_visitor_cannot_choose_the_recipient(self):
        _, _, _, log = post(fields(to="attacker@example.test", FORMS_TO="attacker@example.test", **{"from": "x@example.test"}))
        self.assertNotIn("attacker@example.test", log)

    def test_one_form_can_have_its_own_recipients(self):
        env = {**ENV, "FORMS_TO_CANDIDATURE": "rh@example.test, direction@example.test"}
        _, _, body, log = post(application(job="Candidature spontanée"), env=env)
        self.assertTrue(body["ok"])
        self.assertEqual(dry_log(log)["to"], ["rh@example.test", "direction@example.test"])
        options = endpoint.email_options("candidature", endpoint.clean(application(job="Candidature spontanée")), env, False)
        self.assertEqual(options["subject"], "[Site web] Candidature — Candidature spontanée — Ada Lovelace")

    def test_test_mode_marks_the_subject(self):
        options = endpoint.email_options("contact", endpoint.clean(fields()), ENV, True)
        self.assertEqual(options["subject"], "[TEST] [Site web] Contact — Laval — Ada Lovelace")

    def test_missing_settings_send_nothing(self):
        for env in ({"FORMS_MODE": "dry"}, {**ENV, "FORMS_TO": "not-an-address"}, {**ENV, "FORMS_FROM": "no-reply@example.test"}):
            status, _, body, log = post(fields(), env=env)
            self.assertEqual((status, body["error"]), (503, "not_configured"))
            self.assertNotIn("would send", log)

    def test_live_mode_refuses_without_the_turnstile_secret(self):
        for mode in ("live", None, " Live "):
            env = {**ENV, "FORMS_MODE": mode} if mode is not None else {k: v for k, v in ENV.items() if k != "FORMS_MODE"}
            status, _, body, _ = post(fields(), env=env)
            self.assertEqual((status, body["error"]), (503, "captcha_not_configured"))

    def test_mode_is_read_loosely_and_unknown_modes_send_nothing(self):
        self.assertEqual(post(fields(), env={**ENV, "FORMS_MODE": " Dry "})[0], 200)
        for mode in ("preview", "dryrun"):
            status, _, body, log = post(fields(), env={**ENV, "FORMS_MODE": mode})
            self.assertEqual((status, body["error"]), (503, "not_configured"))
            self.assertNotIn("would send", log)

    def test_consent_is_required(self):
        for value in (None, "", "false", "off"):
            status, _, body, _ = post(fields(**{"consent[]": value}))
            self.assertEqual((status, body["error"]), (400, "missing_consent"))

    def test_required_fields_and_email_format(self):
        self.assertEqual(post(fields(message=""))[2]["error"], "missing_message")
        for email in ("ada", "ada@gmailcom", "<ada@example.test>", "ada@example.test, eve@example.test"):
            self.assertEqual(post(fields(email=email))[2]["error"], "invalid_email")
        self.assertEqual(post(fields(tel=""))[2]["error"], "missing_tel")
        self.assertEqual(post(fields(clinic=""))[2]["error"], "missing_clinic")
        self.assertEqual(post(application(tel=""))[2]["error"], "missing_tel")
        self.assertEqual(post(application(job=""))[2]["error"], "missing_job")
        self.assertEqual(post(fields(form="newsletter"))[2]["error"], "unknown_form")

    def test_spam_is_dropped_quietly(self):
        for over in ({"website": "http://spam.example"}, {"_t": "1200"}):
            status, _, body, log = post(fields(**over))
            self.assertEqual((status, body), (200, {"ok": True, "delivery_accepted": False}))
            self.assertIn("spam_dropped", log)
            self.assertNotIn("would send", log)

    def test_only_this_sites_pages_may_post(self):
        self.assertEqual(post(fields(), origin="https://evil.example")[0:3:2], (403, {"ok": False, "error": "origin"}))
        self.assertEqual(post(fields(), origin="null")[0], 403)
        self.assertEqual(post(fields(), origin="https://www.cliniquesantevoyage.com")[0], 200)
        self.assertEqual(post(fields(), origin=None)[0], 200)
        preview = {**ENV, "VERCEL_URL": "gsv-abc123.vercel.app"}
        self.assertEqual(post(fields(), origin="https://gsv-abc123.vercel.app", env=preview)[0], 200)
        listed = {**ENV, "FORMS_ALLOWED_ORIGINS": "http://localhost:4321"}
        self.assertEqual(post(fields(), origin="http://localhost:4321", env=listed)[0], 200)
        self.assertEqual(post(fields(), origin=ORIGIN, env=listed)[0], 403)

    def test_files_only_on_applications_and_only_documents(self):
        cv = ("attachments", "cv.pdf", b"%PDF-1.4 test")
        status, _, body, log = post(application(), files=[cv])
        self.assertEqual((status, body["ok"]), (200, True))
        self.assertEqual(dry_log(log)["attachments"], 1)
        self.assertEqual(post(fields(), files=[cv])[2]["error"], "files_not_allowed")
        self.assertEqual(post(application(), files=[("attachments", "cv.exe", b"MZ")])[2]["error"], "file_type")
        docx = ("attachments", "cv.docx", b"PK\x03\x04 test")
        doc = ("attachments", "cv.doc", b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1 test")
        self.assertEqual(post(application(), files=[docx, doc])[0], 200)
        # an extension the content doesn't match
        self.assertEqual(post(application(), files=[("attachments", "cv.pdf", b"MZ not a pdf")])[2]["error"], "file_type")
        three = [("attachments", f"cv{i}.pdf", b"%PDF-1.4") for i in range(3)]
        self.assertEqual(post(application(), files=three)[2]["error"], "too_many_files")

    def test_logs_never_carry_field_values_on_errors(self):
        _, _, _, log = post(fields(email="secret-address", message="secret message"))
        self.assertNotIn("secret", log)

    def test_without_javascript_the_browser_is_sent_back_to_the_page(self):
        status, headers, _, _ = post(fields(), accept=None)
        self.assertEqual((status, headers["Location"]), (303, "/contact/"))

    def test_the_way_back_never_leaves_the_site(self):
        headers = {"content-type": f"multipart/form-data; boundary={BOUNDARY}",
                   "referer": "https://attacker.example//evil.example/x"}
        with contextlib.redirect_stderr(io.StringIO()):
            status, out, _ = endpoint.handle("POST", headers, multipart(fields()), dict(ENV))
        self.assertEqual((status, out["Location"]), (303, "/"))

    def test_only_post(self):
        status, _, body = endpoint.handle("GET", {"accept": "application/json"}, b"", dict(ENV))
        self.assertEqual((status, json.loads(body)["error"]), (405, "method_not_allowed"))


if __name__ == "__main__":
    unittest.main()
