// Wording of the site's forms (src/components/SiteForm.astro): labels, the error under each field and the
// notification after sending. After Priveo's (web-priveo-sante: site/src/lib/i18n.ts, « form.* »), with this
// site's name and contact details.
import { CONTACT, footers, type Lang } from './site';

/** The form's key at the endpoint (api/form.py). */
export type FormKey = 'contact' | 'candidature';

const phone = `1-${CONTACT.phone}`;

export const formCopy = {
  fr: {
    labels: {
      firstName: 'Prénom',
      lastName: 'Nom',
      email: 'Courriel',
      phone: 'Téléphone',
      clinic: 'Clinique',
      job: 'Poste',
      message: 'Message',
      cv: 'CV (facultatif)',
      fileHint: 'PDF, DOC ou DOCX — 4 Mo max. au total',
      chooseFile: 'Ajouter un fichier',
      remove: 'Retirer',
      submit: { contact: 'Envoyer', candidature: 'Soumettre ma candidature' },
    },
    errors: {
      firstName: 'Veuillez entrer un prénom valide',
      lastName: 'Veuillez entrer votre nom de famille',
      email: 'Veuillez entrer une adresse courriel valide',
      phone: 'Veuillez entrer un numéro de téléphone valide',
      message: 'Veuillez écrire votre message',
      select: 'Veuillez choisir une option',
      consent: 'Veuillez accepter la politique de confidentialité',
      fileType: 'Format non accepté : PDF, DOC ou DOCX seulement.',
      fileRefusedSize: 'Fichier {file} refusé : 4 Mo au maximum.',
      fileRefusedLimit: 'Fichier {file} refusé : nombre maximal de fichiers dépassé.',
    },
    messages: {
      sending: 'Envoi…',
      close: 'Fermer',
      captcha: 'Nous n’avons pas pu vérifier que vous n’êtes pas un robot. Rechargez la page et réessayez.',
      fileSize: 'Fichier trop volumineux : 4 Mo au maximum au total (PDF, DOC ou DOCX).',
      noscript: `Ce formulaire a besoin de JavaScript. Activez-le dans votre navigateur, ou joignez-nous au ${phone} ou à ${CONTACT.email}.`,
      errorText: `Un problème technique nous empêche de le recevoir. Réessayez dans quelques minutes, ou joignez-nous au ${phone} ou à ${CONTACT.email}. Votre texte est conservé dans le formulaire.`,
      contact: { sentTitle: 'Message envoyé', sentText: 'Nous vous répondrons dans les plus brefs délais.', errorTitle: 'Votre message n’a pas été envoyé' },
      candidature: {
        sentTitle: 'Candidature envoyée',
        sentText: 'Merci. Nous communiquerons avec vous si votre profil correspond à un poste.',
        errorTitle: 'Votre candidature n’a pas été envoyée',
      },
    },
    // The sentence beside the consent checkbox: before the link, the link, after it.
    consent: {
      contact: ['En soumettant ce formulaire, j’accepte que le Groupe Santé Voyage traite mes renseignements personnels pour répondre à ma demande, conformément à sa ', 'politique de confidentialité', '.'],
      candidature: ['En soumettant ce formulaire, j’accepte que le Groupe Santé Voyage traite mes renseignements personnels aux fins de ma candidature, conformément à sa ', 'politique de confidentialité', '.'],
    },
  },
  en: {
    labels: {
      firstName: 'First name',
      lastName: 'Last name',
      email: 'Email',
      phone: 'Phone',
      clinic: 'Clinic',
      job: 'Position',
      message: 'Message',
      cv: 'Resume (optional)',
      fileHint: 'PDF, DOC or DOCX — 4 MB max. in total',
      chooseFile: 'Add a file',
      remove: 'Remove',
      submit: { contact: 'Send', candidature: 'Submit my application' },
    },
    errors: {
      firstName: 'Please enter a valid first name',
      lastName: 'Please enter your last name',
      email: 'Please enter a valid email address',
      phone: 'Please enter a valid phone number',
      message: 'Please write your message',
      select: 'Please choose an option',
      consent: 'Please accept the privacy policy',
      fileType: 'Unsupported format: PDF, DOC or DOCX only.',
      fileRefusedSize: 'File {file} refused: 4 MB maximum.',
      fileRefusedLimit: 'File {file} refused: too many files.',
    },
    messages: {
      sending: 'Sending…',
      close: 'Close',
      captcha: 'We couldn’t verify you’re not a robot. Reload the page and try again.',
      fileSize: 'File too large: 4 MB maximum in total (PDF, DOC or DOCX).',
      noscript: `This form needs JavaScript. Turn it on in your browser, or reach us at ${phone} or ${CONTACT.email}.`,
      errorText: `A technical problem is stopping us from receiving it. Try again in a few minutes, or reach us at ${phone} or ${CONTACT.email}. Your text is kept in the form.`,
      contact: { sentTitle: 'Message sent', sentText: 'We’ll reply as soon as possible.', errorTitle: 'Your message was not sent' },
      candidature: {
        sentTitle: 'Application sent',
        sentText: 'Thank you. We’ll contact you if your profile matches a position.',
        errorTitle: 'Your application was not sent',
      },
    },
    consent: {
      contact: ['By submitting this form, I agree that Groupe Santé Voyage may process my personal information to respond to my request, in accordance with its ', 'privacy policy', '.'],
      candidature: ['By submitting this form, I agree that Groupe Santé Voyage may process my personal information for the purposes of my application, in accordance with its ', 'privacy policy', '.'],
    },
  },
} satisfies Record<Lang, unknown>;

export const privacyHref = (lang: Lang) => footers[lang].privacy.href;
