// The vaccine tiles (src/components/priveo/LinkTiles.astro on the Vaccination and General vaccination
// pages): a short disease name and the vaccine product name(s), by vaccine page key (src/data/vaccines).
// Product names come from:
// - Priveo Santé's price list (src/data/tarifs.ts), for the vaccines the clinic lists with a price;
// - the vaccine pages themselves, which quote the INSPQ PIQ (« produits distribués au Canada »):
//   coqueluche, diphtérie and tétanos (Td Adsorbées, Adacel, Boostrix), oreillons and rubéole
//   (M-M-R II, Priorix);
// - the PIQ (now on msss.gouv.qc.ca/professionnels/vaccination/piq-vaccins/), « Composition », read
//   2026-11-29, for yellow fever (FJ, updated 2026-04-30: YF-VAX), Hib (2026-04-02: Act-HIB), polio
//   (VPI, 2026-01-29: Imovax Polio) and varicella (Var, 2026-11-26: Varilrix, Varivax).
import type { Lang } from './site';

type Text = Record<Lang, string>;

export const vaccineNames: Record<string, { disease: Text; vaccine: string }> = {
  bexsero: { disease: { fr: 'Méningocoque B', en: 'Meningococcal B' }, vaccine: 'Bexsero' },
  chikungunya: { disease: { fr: 'Chikungunya', en: 'Chikungunya' }, vaccine: 'IXCHIQ' },
  'cholera-etec': { disease: { fr: 'Choléra et ETEC', en: 'Cholera and ETEC' }, vaccine: 'Dukoral' },
  coqueluche: { disease: { fr: 'Coqueluche', en: 'Whooping cough' }, vaccine: 'Adacel, Boostrix' },
  diphterie: { disease: { fr: 'Diphtérie', en: 'Diphtheria' }, vaccine: 'Td Adsorbées, Adacel, Boostrix' },
  dukoral: { disease: { fr: 'Diarrhée du voyageur', en: 'Travellers’ diarrhea' }, vaccine: 'Dukoral' },
  'encephalite-japonaise': { disease: { fr: 'Encéphalite japonaise', en: 'Japanese encephalitis' }, vaccine: 'Ixiaro' },
  'fievre-jaune': { disease: { fr: 'Fièvre jaune', en: 'Yellow fever' }, vaccine: 'YF-VAX' },
  grippe: { disease: { fr: 'Grippe (influenza)', en: 'Influenza (flu)' }, vaccine: 'Flucelvax' },
  'hepatite-a': { disease: { fr: 'Hépatite A', en: 'Hepatitis A' }, vaccine: 'Havrix, Avaxim' },
  'hepatite-b': { disease: { fr: 'Hépatite B', en: 'Hepatitis B' }, vaccine: 'Engerix-B' },
  twinrix: { disease: { fr: 'Hépatites A et B', en: 'Hepatitis A and B' }, vaccine: 'Twinrix' },
  hib: { disease: { fr: 'Haemophilus influenzae type b (Hib)', en: 'Haemophilus influenzae type b (Hib)' }, vaccine: 'Act-HIB' },
  meningocoque: { disease: { fr: 'Méningocoque', en: 'Meningococcal disease' }, vaccine: 'Nimenrix, Menveo' },
  oreillons: { disease: { fr: 'Oreillons', en: 'Mumps' }, vaccine: 'M-M-R II, Priorix' },
  pneumocoque: { disease: { fr: 'Pneumocoque', en: 'Pneumococcal disease' }, vaccine: 'Prevnar 20' },
  poliomyelite: { disease: { fr: 'Poliomyélite', en: 'Polio' }, vaccine: 'Imovax Polio' },
  rage: { disease: { fr: 'Rage', en: 'Rabies' }, vaccine: 'Imovax, RabAvert' },
  rougeole: { disease: { fr: 'Rougeole', en: 'Measles' }, vaccine: 'M-M-R II, Priorix' },
  rubeole: { disease: { fr: 'Rubéole', en: 'Rubella' }, vaccine: 'M-M-R II, Priorix' },
  tetanos: { disease: { fr: 'Tétanos', en: 'Tetanus' }, vaccine: 'Td Adsorbées, Adacel, Boostrix' },
  typhoide: { disease: { fr: 'Typhoïde', en: 'Typhoid' }, vaccine: 'Typhim Vi, Vivotif' },
  varicelle: { disease: { fr: 'Varicelle', en: 'Chickenpox (varicella)' }, vaccine: 'Varilrix, Varivax' },
  vph: { disease: { fr: 'Virus du papillome humain (VPH)', en: 'Human papillomavirus (HPV)' }, vaccine: 'Gardasil' },
  zona: { disease: { fr: 'Zona', en: 'Shingles' }, vaccine: 'Shingrix' },
};
