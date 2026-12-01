// The service pages, rebuilt with Priveo's modules (src/views/ServicePage.astro): Consultation,
// Vaccination, Prescription, Telemedicine, Companies and groups, General and Pediatric vaccination (old URLs),
// and Hajj and Umrah (new). Medical site: the text restates the old pages'
// own service descriptions, the clinic's answers (2026-11-12), the telemedicine page and the verified FAQ
// and vaccine pages; the old pages' medical claims that went beyond INSPQ (e.g. Dukoral « probablement »
// recommended for travellers' diarrhea) are left out.
import { BOOKING, type Lang } from './site';

type Text = Record<Lang, string>;

export type Block =
  | { type: 'steps'; tagline: Text; title: Text; steps: { title: Text; text: Text }[] }
  | { type: 'callout'; image?: string; tight?: true; badge: Text; title: Text; text: Text; cta: { label: Text; href: Text }; asideTitle: Text; items: Text[]; source?: { label: Text; href: Text } }
  | { type: 'cards'; id?: string; tagline?: Text; title: Text; lede?: Text; columns?: 2 | 3 | 4; tone?: 'plain' | 'soft'; cards: { title: Text; text: Text; href?: Text; linkLabel?: Text; image?: string }[]; source?: { label: Text; href: Text } }
  /** Short selling points in a row: an icon and a few words each. */
  | { type: 'highlights'; tagline?: Text; title: Text; items: { icon: string; label: Text }[] }
  /** Two options side by side (a title and one sentence each, or a big figure), and one call to action. */
  | { type: 'costs'; id?: string; tagline?: Text; title: Text; lede?: Text; options: { label: Text; figure?: Text; unit?: Text; text: Text }[]; cta: { label: Text; href: Text } }
  /** A clickable tile per vaccine page, name only (no price); `topics` limits them to those pages
   *  (src/data/vaccines keys, or « rage »); `note` is added after the lede. */
  | { type: 'vaccines'; id?: string; tagline: Text; title: Text; lede: Text; note?: Text; topics?: string[] }
  | { type: 'faq'; ids: string[] }
  /** Rows of a country page (src/data/countries/<slug>.json), word for word, with the INSPQ source. */
  | { type: 'country'; slug: string; tagline: Text; title: Text; lede: Text; rows: string[]; all: Text }
  /** The company's story in two eras, each under its logo; `future` greys a planned milestone. */
  | { type: 'timeline'; tagline?: Text; title: Text; lede?: Text; eras: { tone: 'gsv' | 'priveo'; label?: Text; logo: { src: string; alt: Text; width: number; height: number }; items: { year: string; text: Text; future?: true }[] }[] }
  /** People with a square portrait, a role and a short bio (e.g. the founders). */
  | { type: 'people'; tagline?: Text; title: Text; people: { name: Text; role: Text; text: Text; image: string }[] }
  /** The homepage's Google review cards (src/data/home.ts). */
  | { type: 'testimonials' }
  | { type: 'clinics' }
  | { type: 'booking' }
  /** Québec's vaccination schedule for children (src/data/calendar.ts). */
  | { type: 'calendar'; id?: string; tagline: Text; title: Text; lede?: Text }
  /** A slim banner to another page (the photo is decorative). */
  | { type: 'banner'; title: Text; text: Text; cta: { label: Text; href: Text }; image: string };

export interface ServicePage {
  route: Text;
  hero: { tagline: Text; title: Text; description: Text; image: { src: string; width: number; height: number; alt: Text } };
  blocks: Block[];
}

const tele: Text = { fr: '/consultation-en-telemedecine/', en: '/en/telemedicine-consultation/' };
const faqPage: Text = { fr: '/foire-aux-questions-sur-la-clinique-voyage/', en: '/en/frequently-asked-questions-about-the-travel-clinic/' };
const tarifs: Text = { fr: '/tarifs/', en: '/en/pricing/' };
const more: Text = { fr: 'En savoir plus', en: 'Learn more' };
// Banner to the Hajj and Umrah page (not in the menu), at the end of Consultation and Vaccination.
const hajjBanner: Block = {
  type: 'banner',
  title: { fr: 'Vous partez pour le Hadj ou la Omra ?', en: 'Going on Hajj or Umrah?' },
  text: {
    fr: 'Le vaccin contre le méningocoque est exigé. Voyez les exigences et les recommandations de l’INSPQ pour l’Arabie saoudite.',
    en: 'The meningococcal vaccine is required. See the INSPQ requirements and recommendations for Saudi Arabia.',
  },
  cta: { label: { fr: 'Préparer mon pèlerinage', en: 'Prepare my pilgrimage' }, href: { fr: '/pelerinage-hadj-omra/', en: '/en/hajj-umrah-pilgrimage/' } },
  image: '/wp-content/uploads/2025/02/prophet-mohammed-mosque-al-masjid-an-nabawi-um-2023-11-27-05-14-01-utc-768x576.jpg',
};
const booking: Text = { fr: BOOKING, en: BOOKING };
const contact: Text = { fr: 'mailto:info@cliniquesantevoyage.com', en: 'mailto:info@cliniquesantevoyage.com' };

export const servicePages: ServicePage[] = [
  // ---- Consultation ----------------------------------------------------------------------------------------
  {
    route: { fr: '/consultation/', en: '/en/consultation/' },
    hero: {
      tagline: { fr: 'Consultation santé-voyage', en: 'Travel health consultation' },
      title: { fr: 'Consultation médicale pré-voyage', en: 'Pre-travel medical consultation' },
      description: {
        fr: 'Votre santé et votre sécurité devraient être au cœur de la planification de votre voyage. Nos professionnels de la santé vous aident à vous y retrouver parmi les vaccins et les médicaments destinés aux voyageurs.',
        en: 'Your health and safety should be at the heart of planning your trip. Our health professionals help you find your way through the vaccines and medications designed for travellers.',
      },
      image: { src: '/images/clinics/reception.jpg', width: 1000, height: 1000, alt: { fr: 'Accueil d’une clinique', en: 'Reception at a clinic' } },
    },
    blocks: [
      {
        type: 'steps',
        tagline: { fr: 'Déroulement', en: 'How it works' },
        title: { fr: 'Comment se déroule la consultation', en: 'How the consultation works' },
        steps: [
          {
            title: { fr: 'Nous recueillons vos renseignements', en: 'We gather your information' },
            text: {
              fr: 'Les pays et les régions visités, la durée et le type de voyage (circuit, sac à dos, trek…), votre santé et les vaccins que vous avez reçus.',
              en: 'The countries and regions you will visit, the length and type of trip (tour, backpacking, trek…), your health and the vaccines you have received.',
            },
          },
          {
            title: { fr: 'Nous évaluons vos besoins', en: 'We assess your needs' },
            text: {
              fr: 'Une infirmière spécialisée en santé-voyage évalue votre itinéraire et les risques pour votre santé.',
              en: 'A nurse who specializes in travel health assesses your itinerary and the risks to your health.',
            },
          },
          {
            title: { fr: 'Nous vous conseillons', en: 'We advise you' },
            text: {
              fr: 'Vous recevez des conseils santé pour votre voyage, des recommandations de vaccins et, au besoin, une prescription.',
              en: 'You receive health advice for your trip, vaccine recommendations and, if needed, a prescription.',
            },
          },
          {
            title: { fr: 'Au besoin, vous rencontrez notre médecin', en: 'If needed, you see our doctor' },
            text: {
              fr: 'Si l’infirmière le juge nécessaire, une consultation avec Dre Dominique Tessier, médecin en santé-voyage, vous est offerte sans frais, même après une consultation en télémédecine.',
              en: 'If the nurse finds it necessary, a consultation with Dr. Dominique Tessier, a travel health physician, is offered at no charge, even after a telemedicine consultation.',
            },
          },
        ],
      },
      {
        type: 'cards',
        tagline: { fr: 'Deux façons de consulter', en: 'Two ways to consult' },
        title: { fr: 'En clinique ou à distance', en: 'In clinic or remotely' },
        columns: 2,
        cards: [
          {
            title: { fr: 'En clinique', en: 'In clinic' },
            text: {
              fr: '<p>Dans l’une de nos quatre cliniques, à Montréal, Laval, Longueuil et Blainville, sur rendez-vous. Les vaccins recommandés vous sont donnés pendant la même visite.</p>',
              en: '<p>At one of our four clinics, in Montreal, Laval, Longueuil and Blainville, by appointment. The recommended vaccines are given during the same visit.</p>',
            },
            image: '/wp-content/uploads/2024/11/medical-staff-vaccinates-a-patient-in-order-to-pre-2024-10-14-08-23-31-utc-1536x1024.jpg',
            href: { fr: '/cliniques/', en: '/en/clinics/' },
            linkLabel: { fr: 'Nos cliniques', en: 'Our clinics' },
          },
          {
            title: { fr: 'En télémédecine', en: 'By telemedicine' },
            text: {
              fr: '<p>De chez vous : évaluation de votre itinéraire, conseils, recommandations de vaccins et, au besoin, une prescription envoyée à votre pharmacie. Les vaccins sont ensuite donnés dans l’une de nos cliniques.</p>',
              en: '<p>From home: an assessment of your itinerary, advice, vaccine recommendations and, if needed, a prescription sent to your pharmacy. Vaccines are then given at one of our clinics.</p>',
            },
            image: '/wp-content/uploads/2025/04/medical-teleconsultation-1.png',
            href: tele,
            linkLabel: { fr: 'La télémédecine', en: 'Telemedicine' },
          },
        ],
      },
      {
        type: 'callout',
        badge: { fr: 'Avant la visite', en: 'Before your visit' },
        title: { fr: 'Préparer votre rendez-vous', en: 'Preparing for your appointment' },
        text: {
          fr: 'Le gouvernement du Canada recommande de consulter environ six semaines avant le départ. Il n’est jamais trop tard pour une consultation. Vous êtes reçu par une infirmière spécialisée en santé-voyage ; au besoin, une consultation complémentaire avec un médecin vous est offerte sans frais.',
          en: 'The Government of Canada advises consulting about six weeks before your trip. It’s never too late for a consultation. You are seen by a nurse who specializes in travel health; if needed, a follow-up consultation with a doctor is offered at no charge.',
        },
        cta: { label: { fr: 'Voir nos tarifs', en: 'See our prices' }, href: tarifs },
        asideTitle: { fr: 'À apporter :', en: 'What to bring:' },
        items: [
          { fr: 'Votre carnet de vaccination', en: 'Your vaccination booklet' },
          { fr: 'L’itinéraire de votre voyage', en: 'Your travel itinerary' },
          { fr: 'La liste des médicaments que vous prenez', en: 'The list of medications you take' },
        ],
      },
      {
        type: 'cards',
        tagline: { fr: 'Pour tous les voyageurs', en: 'For every traveller' },
        title: { fr: 'Chaque voyage a ses particularités', en: 'Every trip is different' },
        tone: 'soft',
        columns: 3,
        cards: [
          {
            title: { fr: 'Voyage en altitude', en: 'High-altitude travel' },
            text: {
              fr: '<p>Un séjour en altitude comporte son lot de défis. Selon votre état de santé et votre destination, nos experts peuvent vous prescrire une médication contre le mal aigu des montagnes.</p>',
              en: '<p>A stay at altitude has its own challenges. Depending on your health and your destination, our experts can prescribe medication for acute mountain sickness.</p>',
            },
            image: '/wp-content/uploads/2023/08/montain-travel-1024x1536.jpg',
            href: { fr: '/voyage-en-altitude/', en: '/en/high-altitude-travel/' },
            linkLabel: more,
          },
          {
            title: { fr: 'Voyage en groupe', en: 'Group travel' },
            text: {
              fr: '<p>Consultation, conférence et vaccination pour les groupes : voyage étudiant, groupe d’une agence, gens d’affaires… La vaccination de groupe contre la rage est possible dans la majorité de nos cliniques.</p>',
              en: '<p>Consultations, talks and vaccination for groups: student trips, agency groups, business travellers… Group rabies vaccination is available at most of our clinics.</p>',
            },
            image: '/wp-content/uploads/2023/08/group-travel-1024x683.jpg',
            href: { fr: `${faqPage.fr}#clinique`, en: `${faqPage.en}#clinique` },
            linkLabel: more,
          },
          {
            title: { fr: 'Enfants, bébés et grossesse', en: 'Children, babies and pregnancy' },
            text: {
              fr: '<p>Nous recevons les voyageurs de tout âge, bébés inclus. Voyager avec des enfants ou pendant une grossesse : consultez les réponses de notre FAQ.</p>',
              en: '<p>We see travellers of all ages, including babies. Travelling with children or during pregnancy: see the answers in our FAQ.</p>',
            },
            image: '/wp-content/uploads/2019/10/travel-itinary-683x1024.jpg',
            href: { fr: `${faqPage.fr}#avant-depart`, en: `${faqPage.en}#avant-depart` },
            linkLabel: { fr: 'Voir la FAQ', en: 'See the FAQ' },
          },
        ],
      },
      { type: 'faq', ids: ['quand-consulter-avant-depart', 'ou-consulter-reseau-public', 'rendez-vous', 'vaccins-meme-visite', 'quoi-apporter', 'medecin-ou-infirmiere', 'frais-consultation'] },
      { type: 'clinics' },
      { type: 'booking' },
      hajjBanner,
    ],
  },

  // ---- Vaccination ------------------------------------------------------------------------------------------
  {
    route: { fr: '/vaccination/', en: '/en/pre-travel-vaccination-clinic/' },
    hero: {
      tagline: { fr: 'Vaccination voyage', en: 'Travel vaccination' },
      title: { fr: 'Clinique de vaccination pré-voyage', en: 'Pre-travel vaccination clinic' },
      description: {
        fr: 'Selon votre voyage, certains vaccins peuvent être fortement recommandés, et d’autres exigés pour entrer dans certains pays.',
        en: 'Depending on your trip, some vaccines may be strongly recommended, and others required to enter certain countries.',
      },
      image: { src: '/wp-content/uploads/2021/12/groupe-sante-voyage-vaccins-obligatoire-vaccination.jpg', width: 1200, height: 768, alt: { fr: 'Vaccination', en: 'Vaccination' } },
    },
    blocks: [
      {
        type: 'callout',
        badge: { fr: 'Sur mesure', en: 'Tailored' },
        title: { fr: 'Un plan de vaccination adapté à votre voyage', en: 'A vaccination plan tailored to your trip' },
        text: {
          fr: 'Nos infirmières d’expérience tiennent compte de votre santé et de votre voyage pour établir votre plan de vaccination. Les vaccins recommandés vous sont donnés pendant la consultation.',
          en: 'Our experienced nurses take your health and your trip into account to build your vaccination plan. The recommended vaccines are given during the consultation.',
        },
        cta: { label: { fr: 'Vaccins par destination', en: 'Vaccines by destination' }, href: { fr: '/pays/', en: '/en/countries/' } },
        asideTitle: { fr: 'Ce que nous considérons :', en: 'What we take into account:' },
        items: [
          { fr: 'Les pays et les régions visités', en: 'The countries and regions you visit' },
          { fr: 'La durée du voyage', en: 'The length of the trip' },
          { fr: 'Votre historique de santé et votre état actuel', en: 'Your health history and current condition' },
          { fr: 'Le type de voyage : circuit, sac à dos, trek…', en: 'The type of trip: tour, backpacking, trek…' },
        ],
      },
      {
        type: 'vaccines',
        tagline: { fr: 'Nos vaccins', en: 'Our vaccines' },
        title: { fr: 'Les vaccins offerts en clinique', en: 'Vaccines available at our clinics' },
        lede: { fr: 'Vaccins de voyage et vaccins généraux. Chaque fiche explique la maladie, à qui le vaccin est recommandé, et ses sources.', en: 'Travel and general vaccines. Each page explains the disease, who the vaccine is recommended for, and its sources.' },
        note: {
          fr: 'Certains vaccins du Programme québécois d’immunisation sont gratuits pour les personnes admissibles ; Groupe Santé Voyage étant une clinique privée, des frais d’injection s’appliquent alors.',
          en: 'Some vaccines in the Québec Immunization Program are free for eligible people; as Groupe Santé Voyage is a private clinic, an injection fee then applies.',
        },
      },
      { type: 'faq', ids: ['vaccins-obligatoires-ou-recommandes', 'plusieurs-vaccins-meme-jour', 'effets-secondaires-vaccins', 'fievre-jaune-centre', 'rage-groupe', 'preuve-vaccination-certificat'] },
      { type: 'clinics' },
      { type: 'booking' },
      hajjBanner,
    ],
  },

  // ---- Prescription ------------------------------------------------------------------------------------------
  {
    route: { fr: '/prescription/', en: '/en/prescription-travel/' },
    hero: {
      tagline: { fr: 'Médicaments de voyage', en: 'Travel medications' },
      title: { fr: 'Prescription de médicament', en: 'Prescription drugs' },
      description: {
        fr: 'Nos professionnels de la santé peuvent vous prescrire les médicaments nécessaires à votre voyage, si votre situation s’y prête.',
        en: 'Our health professionals can prescribe the medications you need for your trip, if your situation calls for it.',
      },
      image: { src: '/wp-content/uploads/2023/08/drinking-water-1536x914.jpg', width: 1536, height: 914, alt: { fr: 'Voyageuse qui boit de l’eau', en: 'Traveller drinking water' } },
    },
    blocks: [
      {
        type: 'cards',
        tagline: { fr: 'Prescription', en: 'Prescriptions' },
        title: { fr: 'Ce que nous pouvons vous prescrire', en: 'What we can prescribe' },
        columns: 3,
        cards: [
          {
            title: { fr: 'Diarrhée du voyageur', en: 'Travellers’ diarrhea' },
            text: {
              fr: '<p>Des conseils pour la prévenir et, lorsque c’est indiqué, une prescription pour la traiter.</p>',
              en: '<p>Advice on preventing it and, when indicated, a prescription to treat it.</p>',
            },
            href: { fr: '/vaccination/diarrhee-du-voyageur-dukoral/', en: '/en/vaccination/travelers-diarrhea-vaccination-dukoral/' },
            linkLabel: more,
          },
          {
            title: { fr: 'Paludisme (malaria)', en: 'Malaria' },
            text: {
              fr: '<p>Selon votre destination, un médicament préventif peut être recommandé, en plus de la protection contre les piqûres de moustiques.</p>',
              en: '<p>Depending on your destination, a preventive medication may be recommended, in addition to protection against mosquito bites.</p>',
            },
            href: { fr: '/vaccination/malaria/', en: '/en/vaccination/malaria/' },
            linkLabel: more,
          },
          {
            title: { fr: 'Mal aigu des montagnes', en: 'Acute mountain sickness' },
            text: {
              fr: '<p>Pour un séjour en altitude, selon votre état de santé et votre destination, une médication préventive peut vous être prescrite.</p>',
              en: '<p>For a stay at altitude, depending on your health and your destination, preventive medication may be prescribed.</p>',
            },
            href: { fr: '/voyage-en-altitude/', en: '/en/high-altitude-travel/' },
            linkLabel: more,
          },
        ],
      },
      {
        // Priveo Santé's prescription renewal service, in its own words (priveosante.com/services/
        // renouvellement-medicaments/, read 2026-11-29). No price: that page shows two different ones.
        type: 'callout',
        tight: true,
        badge: { fr: 'Avec Priveo Santé', en: 'With Priveo Santé' },
        title: { fr: 'Vos médicaments habituels', en: 'Your usual medications' },
        text: {
          fr: 'La consultation santé-voyage porte seulement sur les médicaments liés à votre voyage. Pour renouveler vos médicaments habituels avant de partir, Priveo Santé vous offre un service de renouvellement de médicaments, en clinique ou en ligne : un médecin ou une IPS évalue votre situation et peut délivrer une ordonnance pour la plupart des médicaments.',
          en: 'The travel health consultation covers only medications related to your trip. To refill your usual medications before you leave, Priveo Santé offers a prescription refill service, in clinic or online: a doctor or IPS assesses your situation and can issue a prescription for most medications.',
        },
        cta: {
          label: { fr: 'Renouveler mes médicaments', en: 'Refill my prescriptions' },
          href: { fr: 'https://priveosante.com/services/renouvellement-medicaments/', en: 'https://priveosante.com/en/services/prescription-refills/' },
        },
        asideTitle: { fr: 'Renouvellement de médicaments :', en: 'Prescription refills:' },
        items: [
          { fr: 'Avec nos médecins et IPS', en: 'With our doctors and IPS' },
          { fr: 'Consultations en clinique et en virtuel', en: 'In-clinic and virtual consultations' },
          { fr: 'Ordonnance envoyée directement à votre pharmacie', en: 'Prescription sent directly to your pharmacy' },
          { fr: 'Pour les patients de tous les âges', en: 'For patients of all ages' },
        ],
      },
      { type: 'faq', ids: ['paludisme-medicaments-duree', 'diarrhee-du-voyageur-prevenir', 'dukoral-diarrhee-du-voyageur', 'medicaments-habituels', 'telemedecine'] },
      { type: 'booking' },
    ],
  },

  // ---- Telemedicine ------------------------------------------------------------------------------------------
  {
    route: tele,
    hero: {
      tagline: { fr: 'Télémédecine', en: 'Telemedicine' },
      title: { fr: 'Télémédecine santé voyage', en: 'Travel Health Telemedicine' },
      description: {
        fr: 'Notre service de consultation en télémédecine vous permet de consulter un professionnel de la santé voyage du confort de votre foyer.',
        en: 'Our telemedicine consultation service lets you consult a travel health professional from the comfort of your home.',
      },
      image: { src: '/wp-content/uploads/elementor/thumbs/pexels-karolina-grabowska-7195306-scaled-qawxr71gezhq8230tpb29symkujsxx3mupc4tvgxnc.jpg', width: 1200, height: 800, alt: { fr: 'Consultation en ligne', en: 'Online consultation' } },
    },
    blocks: [
      {
        type: 'steps',
        tagline: { fr: 'Comment ça fonctionne', en: 'How it works' },
        title: { fr: 'Votre consultation à distance', en: 'Your remote consultation' },
        steps: [
          {
            title: { fr: 'Prenez rendez-vous', en: 'Book an appointment' },
            text: { fr: 'Choisissez une consultation en télémédecine, à la date et à l’heure qui vous conviennent.', en: 'Choose a telemedicine consultation, on the date and at the time that suit you.' },
          },
          {
            title: { fr: 'Consultez de chez vous', en: 'Consult from home' },
            text: { fr: 'Un professionnel de la santé voyage évalue votre itinéraire et les risques pour votre santé, et vous donne des conseils pour votre voyage.', en: 'A travel health professional assesses your itinerary and the risks to your health, and gives you advice for your trip.' },
          },
          {
            title: { fr: 'Recevez vos vaccins et vos médicaments', en: 'Get your vaccines and medications' },
            text: { fr: 'Les vaccins recommandés sont donnés dans l’une de nos cliniques ; au besoin, la prescription est envoyée à votre pharmacie.', en: 'The recommended vaccines are given at one of our clinics; if needed, the prescription is sent to your pharmacy.' },
          },
        ],
      },
      {
        type: 'cards',
        tagline: { fr: 'Pendant la consultation', en: 'During the consultation' },
        title: { fr: 'Ce que vous recevez', en: 'What you receive' },
        columns: 4,
        tone: 'soft',
        cards: [
          { title: { fr: 'Une évaluation', en: 'An assessment' }, text: { fr: '<p>De votre itinéraire et des risques pour votre santé.</p>', en: '<p>Of your itinerary and the risks to your health.</p>' } },
          { title: { fr: 'Des conseils', en: 'Advice' }, text: { fr: '<p>Des conseils santé pour votre prochain voyage.</p>', en: '<p>Health advice for your next trip.</p>' } },
          { title: { fr: 'Des recommandations', en: 'Recommendations' }, text: { fr: '<p>Des recommandations de vaccins personnalisées.</p>', en: '<p>Personalized vaccine recommendations.</p>' } },
          { title: { fr: 'Une prescription', en: 'A prescription' }, text: { fr: '<p>Au besoin, envoyée directement à votre pharmacie.</p>', en: '<p>If needed, sent directly to your pharmacy.</p>' } },
        ],
      },
      { type: 'faq', ids: ['telemedecine', 'rendez-vous', 'quoi-apporter', 'quand-consulter-avant-depart', 'frais-consultation'] },
      { type: 'clinics' },
      { type: 'booking' },
    ],
  },

  // ---- Companies and groups (replaces the imported « Vaccination en entreprise ») --------------------------
  {
    route: { fr: '/vaccination-en-entreprise/', en: '/en/vaccination-in-the-workplace/' },
    hero: {
      tagline: { fr: 'Entreprises et groupes', en: 'Companies and groups' },
      title: { fr: 'Vaccination en entreprise et services de groupe', en: 'Workplace vaccination and group services' },
      description: {
        fr: 'Offrir la santé à vos employés, c’est possible, et nous nous déplaçons. Nous accompagnons aussi les écoles et les groupes de voyageurs.',
        en: 'Offering health to your employees is possible, and we come to you. We also serve schools and groups of travellers.',
      },
      // Unsplash gMsnXqILjp4 (Unsplash licence), downloaded 2026-11-30.
      image: { src: '/images/photos/entreprise.jpg', width: 1600, height: 1067, alt: { fr: 'Une présentation devant une équipe en salle de conférence', en: 'A presentation to a team in a conference room' } },
    },
    blocks: [
      {
        // The group offer as the client described it (2026-11-30).
        type: 'highlights',
        tagline: { fr: 'Notre offre de groupe', en: 'Our group offer' },
        title: { fr: 'Une offre clé en main pour votre groupe', en: 'A turnkey offer for your group' },
        items: [
          { icon: 'users', label: { fr: 'Groupes de 10 à 200 personnes', en: 'Groups of 10 to 200 people' } },
          { icon: 'map-pin', label: { fr: 'Partout dans le Grand Montréal', en: 'Anywhere in Greater Montreal' } },
          { icon: 'info', label: { fr: 'Séance d’information gratuite', en: 'Free information session' } },
          { icon: 'calendar', label: { fr: 'Plateforme personnalisée', en: 'Custom platform' } },
        ],
      },
      {
        type: 'cards',
        tone: 'soft',
        tagline: { fr: 'Nos services', en: 'Our services' },
        title: { fr: 'Pour les entreprises, les écoles et les groupes', en: 'For companies, schools and groups' },
        columns: 3,
        cards: [
          {
            title: { fr: 'Vaccination en entreprise', en: 'Workplace vaccination' },
            image: '/wp-content/uploads/2021/12/groupe-sante-voyage-page-header-vaccination-pre-voyage-768x462.jpg',
            text: {
              fr: '<p>Toute la gamme de vaccins peut être donnée en entreprise. Nos professionnels de la santé se déplacent aux lieux et aux heures qui vous conviennent.</p>',
              en: '<p>The full range of vaccines can be given at your workplace. Our health professionals come to the place and at the time that suit you.</p>',
            },
            href: contact,
            linkLabel: { fr: 'Demander une offre', en: 'Ask for an offer' },
          },
          {
            title: { fr: 'Vaccination contre la grippe', en: 'Flu vaccination' },
            image: '/images/services/grippe.jpg',
            text: {
              fr: '<p>La saison de la grippe approche ? Faites vacciner vos employés sur place, sans file d’attente.</p>',
              en: '<p>Flu season is coming? Have your employees vaccinated on site, without lining up.</p>',
            },
            href: { fr: '/vaccination/grippe-influenza/', en: '/en/vaccination/influenza-vaccination/' },
            linkLabel: more,
          },
          {
            title: { fr: 'Employés qui voyagent à l’étranger', en: 'Employees travelling abroad' },
            image: '/images/services/aeroport.jpg',
            text: {
              fr: '<p>Consultation santé-voyage et vaccins pour vos employés qui partent à l’international, en clinique ou en télémédecine ; les vaccins peuvent aussi être donnés dans vos locaux.</p>',
              en: '<p>Travel health consultations and vaccines for your employees going abroad, in clinic or by telemedicine; vaccines can also be given at your workplace.</p>',
            },
            href: { fr: '/consultation/', en: '/en/consultation/' },
            linkLabel: more,
          },
          {
            title: { fr: 'Voyages scolaires et de groupe', en: 'School and group trips' },
            image: '/wp-content/uploads/2023/08/group-travel-768x512.jpg',
            text: {
              fr: '<p>Une conférence santé-voyage pour les groupes de voyageurs (voyage étudiant, groupe organisé par une agence, gens d’affaires, etc.), à partir de 10 participants.</p>',
              en: '<p>A travel health talk for groups of travellers (student trips, groups organized by an agency, business travellers, etc.), from 10 participants.</p>',
            },
            href: contact,
            linkLabel: { fr: 'Organiser une conférence', en: 'Book a talk' },
          },
          {
            title: { fr: 'Vaccination de groupe contre la rage', en: 'Group rabies vaccination' },
            image: '/wp-content/uploads/2019/12/rage-2--768x512.jpg',
            text: {
              fr: '<p>Possible dans la majorité de nos cliniques. Un service qui permet d’économiser de façon importante sur les frais de vaccination.</p>',
              en: '<p>Available at most of our clinics. A service that lets you save significantly on vaccination costs.</p>',
            },
            href: { fr: '/vaccination/rage/', en: '/en/vaccination/rabies-vaccination/' },
            linkLabel: more,
          },
          {
            title: { fr: 'Forfaits de groupe', en: 'Group packages' },
            image: '/wp-content/uploads/2019/12/photo-1531206715517-5c0ba140b2b8-768x512.jpg',
            text: {
              fr: '<p>Des forfaits pour les entreprises, les écoles et les groupes de voyageurs. Écrivez-nous pour obtenir une offre.</p>',
              en: '<p>Packages for companies, schools and groups of travellers. Email us for an offer.</p>',
            },
            href: contact,
            linkLabel: { fr: 'Demander une offre', en: 'Ask for an offer' },
          },
        ],
      },
      {
        type: 'callout',
        badge: { fr: 'Forfaits de groupe', en: 'Group packages' },
        title: { fr: 'Des forfaits pour votre groupe', en: 'Packages for your group' },
        text: {
          fr: 'Nous offrons des forfaits de groupe pour les entreprises, les écoles et les groupes de voyageurs. Écrivez-nous ou appelez au 1-855-582-2246 pour obtenir une offre adaptée à votre groupe.',
          en: 'We offer group packages for companies, schools and groups of travellers. Email us or call 1-855-582-2246 for an offer tailored to your group.',
        },
        cta: { label: { fr: 'Demander une offre', en: 'Ask for an offer' }, href: contact },
        asideTitle: { fr: 'Pourquoi vacciner en entreprise :', en: 'Why vaccinate at work:' },
        items: [
          { fr: 'Prévenir l’absentéisme', en: 'Prevent absenteeism' },
          { fr: 'Un milieu de travail plus sain et sécuritaire', en: 'A healthier and safer workplace' },
          { fr: 'Faire preuve de solidarité envers vos employés', en: 'Show your employees you care' },
        ],
      },
      { type: 'faq', ids: ['groupes', 'rage-groupe', 'frais-consultation', 'modes-de-paiement'] },
      { type: 'booking' },
    ],
  },

  // ---- Hajj and Umrah ----------------------------------------------------------------------------------------
  {
    route: { fr: '/pelerinage-hadj-omra/', en: '/en/hajj-umrah-pilgrimage/' },
    hero: {
      tagline: { fr: 'Pèlerinage', en: 'Pilgrimage' },
      title: { fr: 'Pèlerinage du Hadj et de la Omra', en: 'Hajj and Umrah pilgrimage' },
      description: {
        fr: 'Le vaccin contre le méningocoque est exigé pour le Hadj et la Omra. Voici les exigences et les recommandations de l’INSPQ pour l’Arabie saoudite.',
        en: 'The meningococcal vaccine is required for the Hajj and Umrah. Here are the INSPQ requirements and recommendations for Saudi Arabia.',
      },
      image: { src: '/wp-content/uploads/2025/02/prophet-mohammed-mosque-al-masjid-an-nabawi-um-2023-11-27-05-14-01-utc.jpg', width: 1200, height: 800, alt: { fr: 'Mosquée du Prophète à Médine', en: 'The Prophet’s Mosque in Medina' } },
    },
    blocks: [
      {
        type: 'country',
        slug: 'arabie-saoudite',
        tagline: { fr: 'Selon l’INSPQ', en: 'According to the INSPQ' },
        title: { fr: 'Exigences et recommandations pour l’Arabie saoudite', en: 'Requirements and recommendations for Saudi Arabia' },
        lede: { fr: 'Extraits de notre fiche Arabie saoudite, tirée des recommandations de l’INSPQ.', en: 'From our Saudi Arabia page, based on the INSPQ recommendations.' },
        rows: ['meningocoque', 'influenza', 'hepatite-a', 'hepatite-b'],
        all: { fr: 'Toutes les recommandations pour l’Arabie saoudite', en: 'All recommendations for Saudi Arabia' },
      },
      {
        type: 'callout',
        badge: { fr: 'Avant de partir', en: 'Before you leave' },
        title: { fr: 'Préparer votre pèlerinage', en: 'Preparing for your pilgrimage' },
        text: {
          fr: 'Le gouvernement du Canada recommande de consulter environ six semaines avant le départ. Il n’est jamais trop tard pour une consultation. Nos quatre cliniques sont des centres désignés de vaccination contre la fièvre jaune.',
          en: 'The Government of Canada advises consulting about six weeks before your trip. It’s never too late for a consultation. Our four clinics are designated yellow fever vaccination centres.',
        },
        cta: { label: { fr: 'Voir nos tarifs', en: 'See our prices' }, href: tarifs },
        asideTitle: { fr: 'À apporter :', en: 'What to bring:' },
        items: [
          { fr: 'Votre carnet de vaccination', en: 'Your vaccination booklet' },
          { fr: 'L’itinéraire de votre voyage', en: 'Your travel itinerary' },
          { fr: 'La liste des médicaments que vous prenez', en: 'The list of medications you take' },
        ],
      },
      { type: 'faq', ids: ['vaccins-obligatoires-ou-recommandes', 'preuve-vaccination-certificat', 'quand-consulter-avant-depart', 'famille-ensemble'] },
      { type: 'clinics' },
      { type: 'booking' },
    ],
  },

  // ---- General vaccination (replaces the imported page; its own text and vaccine list) -------------------
  {
    route: { fr: '/vaccination-generale/', en: '/en/general-vaccination/' },
    hero: {
      tagline: { fr: 'Vaccination', en: 'Vaccination' },
      title: { fr: 'Vaccination générale', en: 'General vaccination' },
      description: {
        fr: 'Pour mettre à jour votre vaccination de base, recevoir le vaccin contre la grippe saisonnière ou vous protéger avec d’autres vaccins, comme ceux contre le zona ou les VPH.',
        en: 'To update your basic vaccination, get the seasonal flu vaccine or protect yourself with other vaccines, such as those against shingles or HPV.',
      },
      image: { src: '/images/home/vaccination.jpg', width: 1200, height: 800, alt: { fr: 'Une infirmière vaccine une jeune femme', en: 'A nurse vaccinating a young woman' } },
    },
    blocks: [
      {
        type: 'cards',
        tagline: { fr: 'Vaccination générale en clinique', en: 'General vaccination in clinic' },
        title: { fr: 'Un service pour toute la famille', en: 'A service for the whole family' },
        lede: {
          fr: 'La vaccination générale est coordonnée par des infirmières qui ont le souci du détail. Adultes, personnes âgées et jeunes enfants : tous peuvent en profiter.',
          en: 'General vaccination is coordinated by nurses with an eye for detail. Adults, older adults and young children can all benefit.',
        },
        columns: 3,
        cards: [
          {
            title: { fr: 'Vaccination de base', en: 'Basic vaccination' },
            image: '/images/services/vaccin-base.jpg',
            text: {
              fr: '<p>Mettez à jour votre vaccination de base, pour vous comme pour vos enfants : la plupart de nos vaccins généraux font partie du calendrier régulier du Québec.</p>',
              en: '<p>Bring your basic vaccination up to date, for you and your children: most of our general vaccines are part of Québec’s regular schedule.</p>',
            },
            href: { fr: '#vaccins-offerts', en: '#vaccins-offerts' },
            linkLabel: { fr: 'Voir les vaccins offerts', en: 'See the vaccines offered' },
          },
          {
            title: { fr: 'Grippe saisonnière', en: 'Seasonal flu' },
            image: '/images/services/grippe-famille.jpg',
            text: {
              fr: '<p>Recevez le vaccin contre la grippe saisonnière dans l’une de nos quatre cliniques du Grand Montréal, sans file d’attente.</p>',
              en: '<p>Get the seasonal flu vaccine at one of our four clinics across Greater Montreal, without waiting in line.</p>',
            },
            href: { fr: '/vaccination/grippe-influenza/', en: '/en/vaccination/influenza-vaccination/' },
            linkLabel: more,
          },
          {
            title: { fr: 'Zona, VPH et autres vaccins', en: 'Shingles, HPV and other vaccines' },
            image: '/images/clinics/reception.jpg',
            text: {
              fr: '<p>Profitez de la protection d’autres vaccins, comme ceux contre le zona ou les VPH, qu’ils soient couverts ou non par la RAMQ.</p>',
              en: '<p>Benefit from the protection of other vaccines, such as those against shingles or HPV, whether covered by the RAMQ or not.</p>',
            },
            href: { fr: '#cout-des-vaccins', en: '#cout-des-vaccins' },
            linkLabel: { fr: 'Couverts ou non', en: 'Covered or not' },
          },
        ],
      },
      {
        type: 'vaccines',
        id: 'vaccins-offerts',
        tagline: { fr: 'Vaccins offerts', en: 'Vaccines offered' },
        title: { fr: 'Vaccins généraux disponibles en clinique', en: 'General vaccines available at the clinic' },
        lede: { fr: 'Nous nous faisons un devoir de faciliter votre accès à une immunisation sécuritaire.', en: 'We make it our business to help you access safe immunization.' },
        topics: ['chikungunya', 'coqueluche', 'grippe', 'twinrix', 'meningocoque', 'pneumocoque', 'hib', 'vph', 'poliomyelite', 'oreillons', 'rougeole', 'rage', 'rubeole', 'tetanos', 'varicelle', 'zona'],
      },
      {
        // The client's message (2026-11-30): every vaccine is offered, covered by the RAMQ or not. Wording of
        // « couverts par la santé publique (RAMQ) » as on the price list (src/data/tarifs.ts).
        type: 'costs',
        id: 'cout-des-vaccins',
        tagline: { fr: 'Tous les vaccins', en: 'Every vaccine' },
        title: { fr: 'Couverts ou non par la RAMQ, nous les offrons tous', en: 'Covered by the RAMQ or not, we offer them all' },
        options: [
          {
            label: { fr: 'Couverts par la RAMQ', en: 'Covered by the RAMQ' },
            text: {
              fr: 'Les vaccins du Programme québécois d’immunisation auxquels vous êtes admissible.',
              en: 'The Québec Immunization Program vaccines you are eligible for.',
            },
          },
          {
            label: { fr: 'Non couverts', en: 'Not covered' },
            text: {
              fr: 'Tous les autres vaccins recommandés pour vous. Plusieurs assureurs privés les remboursent.',
              en: 'All the other vaccines recommended for you. Many private insurers reimburse them.',
            },
          },
        ],
        cta: { label: { fr: 'Contactez-nous pour en savoir plus', en: 'Contact us to learn more' }, href: contact },
      },
      {
        type: 'callout',
        image: '/images/services/grippe.jpg',
        badge: { fr: 'Grippe', en: 'Flu' },
        title: { fr: 'La saison de la grippe approche et vous voulez éviter les files d’attente ?', en: 'Flu season is coming and you want to avoid the lines?' },
        text: { fr: 'Prenez rendez-vous dans l’une de nos quatre cliniques du Grand Montréal.', en: 'Book an appointment at one of our four clinics across Greater Montreal.' },
        cta: { label: { fr: 'Prendre rendez-vous', en: 'Book an appointment' }, href: booking },
        asideTitle: { fr: 'Pour toute la famille :', en: 'For the whole family:' },
        items: [
          { fr: 'Adultes', en: 'Adults' },
          { fr: 'Personnes âgées', en: 'Older adults' },
          { fr: 'Jeunes enfants', en: 'Young children' },
        ],
      },
      { type: 'faq', ids: ['grippe-vaccin-avant-voyage', 'zona-qui-vacciner', 'vph-vaccin-gratuit', 'modes-de-paiement'] },
      { type: 'clinics' },
      { type: 'booking' },
    ],
  },

  // ---- Pediatric vaccination (replaces « Vaccination infantile »; its own text, Québec.ca for the why) -------
  {
    route: { fr: '/vaccination-infantile/', en: '/en/infant-vaccination/' },
    hero: {
      tagline: { fr: 'Vaccination', en: 'Vaccination' },
      title: { fr: 'Vaccination pédiatrique', en: 'Pediatric vaccination' },
      description: {
        fr: 'Notre équipe adapte son expertise en vaccination aux enfants : efficacité, empathie et rigueur, pour une expérience sans heurt pour l’enfant et ses parents.',
        en: 'Our team adapts its vaccination expertise to children: efficiency, empathy and rigour, for a smooth experience for the child and the parents.',
      },
      image: { src: '/wp-content/uploads/2021/12/vaccination.jpeg', width: 1024, height: 683, alt: { fr: 'Une infirmière vaccine un enfant', en: 'A nurse vaccinating a child' } },
    },
    blocks: [
      {
        type: 'cards',
        tagline: { fr: 'Protéger nos enfants', en: 'Protecting our children' },
        title: { fr: 'La vaccination de vos enfants', en: 'Your children’s vaccination' },
        columns: 3,
        cards: [
          {
            title: { fr: 'De tout âge, y compris les bébés', en: 'All ages, babies included' },
            image: '/images/services/bebe.jpg',
            text: {
              fr: '<p>Nous recevons les enfants de tout âge, y compris les bébés, dans nos quatre cliniques de Montréal, Laval, Longueuil et Blainville.</p>',
              en: '<p>We see children of all ages, babies included, at our four clinics in Montreal, Laval, Longueuil and Blainville.</p>',
            },
            href: { fr: '/cliniques/', en: '/en/clinics/' },
            linkLabel: { fr: 'Nos cliniques', en: 'Our clinics' },
          },
          {
            title: { fr: 'Selon le calendrier du Québec', en: 'Following Québec’s schedule' },
            image: '/images/services/vaccin-base.jpg',
            text: {
              fr: '<p>Le ministère de la Santé et des Services sociaux recommande de faire vacciner les enfants selon le calendrier de vaccination officiel.</p>',
              en: '<p>Québec’s Ministry of Health and Social Services recommends vaccinating children according to the official vaccination schedule.</p>',
            },
            href: { fr: '#calendrier', en: '#calendrier' },
            linkLabel: { fr: 'Voir le calendrier', en: 'See the schedule' },
          },
          {
            title: { fr: 'Avant un voyage', en: 'Before a trip' },
            image: '/images/services/aeroport.jpg',
            text: {
              fr: '<p>Vos enfants voyagent avec vous ? Certains vaccins peuvent être donnés avant l’âge habituel ; nous vous conseillons selon leur âge et la destination.</p>',
              en: '<p>Are your children travelling with you? Some vaccines can be given earlier than the usual age; we advise you based on their age and destination.</p>',
            },
            href: { fr: '/consultation/', en: '/en/consultation/' },
            linkLabel: more,
          },
        ],
      },
      {
        type: 'calendar',
        id: 'calendrier',
        tagline: { fr: 'Calendrier de vaccination', en: 'Vaccination schedule' },
        title: { fr: 'À quel âge vacciner votre enfant ?', en: 'When should your child be vaccinated?' },
        lede: {
          fr: 'Le calendrier de vaccination recommandé au Québec, de la naissance à la 3e année du secondaire.',
          en: 'Québec’s recommended vaccination schedule, from birth to the 3rd year of high school.',
        },
      },
      {
        type: 'cards',
        tagline: { fr: 'Le jour du vaccin', en: 'On vaccination day' },
        title: { fr: 'Préparer votre enfant à la vaccination', en: 'Preparing your child for vaccination' },
        lede: {
          fr: 'Des moyens reconnus pour diminuer la douleur et l’anxiété de votre enfant. Vous pouvez en combiner plusieurs.',
          en: 'Proven ways to reduce your child’s pain and anxiety. You can combine several of them.',
        },
        columns: 2,
        tone: 'soft',
        cards: [
          {
            title: { fr: 'Avant : le préparer', en: 'Before: prepare them' },
            text: {
              fr: '<ul><li>Parlez-lui du vaccin, de la raison pour laquelle il le reçoit et du déroulement de la visite.</li><li>Dites-lui la vérité : il sentira une piqûre ou un pincement, qui ne durera pas longtemps.</li><li>Ne présentez jamais le vaccin comme une punition.</li><li>Racontez-lui une histoire où un enfant reçoit un vaccin, ou regardez ensemble une vidéo sur le sujet.</li></ul>',
              en: '<ul><li>Talk to them about the vaccine, why they are getting it and how the visit will go.</li><li>Tell them the truth: they will feel a prick or a pinch that won’t last long.</li><li>Never present the vaccine as a punishment.</li><li>Tell them a story about a child getting a vaccine, or watch a video on the subject together.</li></ul>',
            },
          },
          {
            title: { fr: 'Pendant : rester calme', en: 'During: stay calm' },
            text: {
              fr: '<ul><li>Restez calme et souriant, et parlez d’une voix normale ; évitez de vous excuser ou de parler de douleur.</li><li>Tenez votre enfant sur vos genoux, dans la position que le vaccinateur vous indique.</li><li>Vous pouvez allaiter votre bébé pendant la vaccination.</li><li>Distrayez-le selon son âge : son jouet ou sa couverture préférés, une chanson, des bulles ou une respiration lente et profonde.</li></ul>',
              en: '<ul><li>Stay calm and smiling, and speak in a normal voice; avoid apologizing or talking about pain.</li><li>Hold your child on your lap, in the position the vaccinator shows you.</li><li>You can breastfeed your baby during the vaccination.</li><li>Distract them in a way that suits their age: their favourite toy or blanket, a song, bubbles or slow, deep breathing.</li></ul>',
            },
          },
        ],
        source: {
          label: { fr: 'Québec.ca, « Diminuer la douleur et l’anxiété liées à la vaccination chez les enfants » (mis à jour le 13 juin 2023)', en: 'Québec.ca, “Reducing the pain and anxiety of vaccination in children” (French page updated June 13, 2023)' },
          href: { fr: 'https://www.quebec.ca/sante/conseils-et-prevention/vaccination/diminuer-douleur-et-anxiete-liees-a-la-vaccination-chez-enfants', en: 'https://www.quebec.ca/en/health/advice-and-prevention/vaccination/reducing-pain-and-anxiety-of-vaccination-children' },
        },
      },
      {
        type: 'callout',
        badge: { fr: 'Pourquoi vacciner ?', en: 'Why vaccinate?' },
        title: { fr: 'Pourquoi la vaccination des enfants ?', en: 'Why vaccinate children?' },
        text: {
          fr: 'Selon le gouvernement du Québec, le risque de contracter plusieurs maladies est très élevé dans la première année de vie ; il recommande donc de faire vacciner les enfants selon le calendrier de vaccination. Un enfant non vacciné risque davantage d’attraper une maladie contagieuse et de la transmettre à d’autres. Avant un voyage à l’étranger, certains vaccins peuvent être donnés avant l’âge recommandé.',
          en: 'According to the Government of Québec, the risk of catching several diseases is very high in a child’s first year of life; it therefore recommends vaccinating children according to the vaccination schedule. An unvaccinated child is more likely to catch a contagious disease and to pass it on to others. Before a trip abroad, some vaccines can be given before the recommended age.',
        },
        source: {
          label: { fr: 'Québec.ca, « Vaccination des enfants » (mis à jour le 20 juillet 2026)', en: 'Québec.ca, “Vaccination for children” (French page updated July 20, 2026)' },
          href: { fr: 'https://www.quebec.ca/sante/conseils-et-prevention/vaccination/vaccination-des-enfants', en: 'https://www.quebec.ca/en/health/advice-and-prevention/vaccination/vaccination-for-children' },
        },
        cta: { label: { fr: 'Prendre rendez-vous', en: 'Book an appointment' }, href: booking },
        asideTitle: { fr: 'Notre approche :', en: 'Our approach:' },
        items: [
          { fr: 'Efficacité', en: 'Efficiency' },
          { fr: 'Empathie', en: 'Empathy' },
          { fr: 'Rigueur', en: 'Rigour' },
        ],
      },
      { type: 'faq', ids: ['enfants', 'enfants-vaccination-voyage', 'rougeole-bebe-6-11-mois', 'hepatite-a-bebes', 'poliomyelite-enfants-bebes', 'famille-ensemble'] },
      { type: 'clinics' },
      { type: 'booking' },
    ],
  },
  // ---- Voyage en altitude ------------------------------------------------------------------------------------
  // Medical facts from the INSPQ « Guide d'intervention santé-voyage », chapters « Altitude »
  // (inspq.qc.ca/sante-voyage/guide/risques/altitude, no update date shown) and « Prévention et traitement
  // des syndromes de haute altitude » (…/risques/prevention-traitement-haute-altitude, updated 2026-03-13),
  // read 2026-11-30. Doses are left out on purpose: they are decided in consultation.
  {
    route: { fr: '/voyage-en-altitude/', en: '/en/high-altitude-travel/' },
    hero: {
      tagline: { fr: 'Santé-voyage', en: 'Travel health' },
      title: { fr: 'Voyage en altitude', en: 'High-altitude travel' },
      description: {
        fr: 'Randonnée, trek ou séjour en montagne : à partir de 2 500 m, les syndromes de haute altitude peuvent mettre la vie en danger. Préparez votre ascension lors d’une consultation santé-voyage.',
        en: 'Hiking, trekking or a stay in the mountains: from 2,500 m, high-altitude illnesses can be life-threatening. Prepare your ascent during a travel health consultation.',
      },
      image: { src: '/wp-content/uploads/2023/08/montain-rainbow-1536x1229.jpg', width: 1536, height: 1229, alt: { fr: 'Montagnes enneigées', en: 'Snowy mountains' } },
    },
    blocks: [
      {
        type: 'cards',
        tagline: { fr: 'Les risques', en: 'The risks' },
        title: { fr: 'Les syndromes de haute altitude', en: 'High-altitude illnesses' },
        lede: {
          fr: 'On parle de haute altitude à partir de 2 500 m. Les syndromes touchent surtout les personnes qui ne sont pas bien acclimatées, et une bonne forme physique ne protège pas.',
          en: 'High altitude starts at 2,500 m. These illnesses mostly affect people who are not well acclimatized, and being fit does not protect you.',
        },
        columns: 3,
        cards: [
          {
            title: { fr: 'Mal aigu des montagnes', en: 'Acute mountain sickness' },
            text: {
              fr: '<p>Le plus fréquent. Il commence de 6 à 12 heures après l’arrivée en altitude : mal de tête, accompagné de perte d’appétit, de nausées ou de vomissements, de fatigue ou d’étourdissements.</p>',
              en: '<p>The most common. It starts 6 to 12 hours after reaching altitude: a headache, with loss of appetite, nausea or vomiting, fatigue or dizziness.</p>',
            },
          },
          {
            title: { fr: 'Œdème cérébral de haute altitude', en: 'High-altitude cerebral edema' },
            text: {
              fr: '<p>Il apparaît de 1 à 3 jours après la montée, surtout au-dessus de 4 300 m : perte de coordination, confusion, somnolence ou comportement inhabituel. Il peut mener rapidement au coma et au décès.</p>',
              en: '<p>It appears 1 to 3 days after the ascent, mostly above 4,300 m: loss of coordination, confusion, drowsiness or unusual behaviour. It can quickly lead to coma and death.</p>',
            },
          },
          {
            title: { fr: 'Œdème pulmonaire de haute altitude', en: 'High-altitude pulmonary edema' },
            text: {
              fr: '<p>Il apparaît plus de 2 jours après la montée, souvent le soir ou après un effort intense : toux sèche, essoufflement inhabituel à l’effort, puis même au repos, et grande fatigue.</p>',
              en: '<p>It appears more than 2 days after the ascent, often in the evening or after intense exercise: a dry cough, unusual shortness of breath on exertion, then even at rest, and extreme fatigue.</p>',
            },
          },
        ],
        source: {
          label: { fr: 'INSPQ, Guide d’intervention santé-voyage, « Altitude »', en: 'INSPQ, Guide d’intervention santé-voyage, “Altitude” (in French)' },
          href: { fr: 'https://www.inspq.qc.ca/sante-voyage/guide/risques/altitude', en: 'https://www.inspq.qc.ca/sante-voyage/guide/risques/altitude' },
        },
      },
      {
        type: 'cards',
        tagline: { fr: 'Prévention', en: 'Prevention' },
        title: { fr: 'Monter graduellement', en: 'Climb gradually' },
        lede: {
          fr: 'C’est l’altitude à laquelle vous dormez qui compte le plus, davantage que l’altitude atteinte pendant la journée.',
          en: 'The altitude at which you sleep matters most, more than the altitude you reach during the day.',
        },
        columns: 3,
        tone: 'soft',
        cards: [
          {
            title: { fr: 'Une première étape', en: 'A first stop' },
            text: {
              fr: '<p>Si vous partez de moins de 1 500 m, dormez au moins une nuit, idéalement de 2 à 4, entre 1 500 et 2 500 m avant de monter plus haut.</p>',
              en: '<p>If you start below 1,500 m, sleep at least one night, ideally 2 to 4, between 1,500 and 2,500 m before going higher.</p>',
            },
          },
          {
            title: { fr: '500 m par jour', en: '500 m a day' },
            text: {
              fr: '<p>Au-dessus de 3 000 m, n’élevez pas votre altitude de sommeil de plus de 500 m par jour, et prévoyez une journée sans monter à chaque tranche de 1 000 m.</p>',
              en: '<p>Above 3,000 m, do not raise your sleeping altitude by more than 500 m a day, and plan a day without climbing for every 1,000 m.</p>',
            },
          },
          {
            title: { fr: 'Pas d’effort intense au début', en: 'No intense exercise at first' },
            text: {
              fr: '<p>Un effort intense pendant les deux premiers jours en haute altitude augmente le risque. Protégez-vous aussi du soleil et du froid, plus forts en altitude.</p>',
              en: '<p>Intense exercise during the first two days at high altitude increases the risk. Also protect yourself from the sun and the cold, both stronger at altitude.</p>',
            },
          },
        ],
        source: {
          label: { fr: 'INSPQ, « Prévention et traitement des syndromes de haute altitude » (mis à jour le 13 mars 2026)', en: 'INSPQ, “Prévention et traitement des syndromes de haute altitude” (in French, updated March 13, 2026)' },
          href: { fr: 'https://www.inspq.qc.ca/sante-voyage/guide/risques/prevention-traitement-haute-altitude', en: 'https://www.inspq.qc.ca/sante-voyage/guide/risques/prevention-traitement-haute-altitude' },
        },
      },
      {
        type: 'callout',
        tight: true,
        badge: { fr: 'Avant le départ', en: 'Before you leave' },
        title: { fr: 'Une prescription pour votre séjour', en: 'A prescription for your trip' },
        text: {
          fr: 'Pour tout séjour avec des nuits à 2 500 m ou plus, l’INSPQ recommande d’offrir une prescription contre le mal aigu des montagnes, et à partir de 3 500 m, contre les œdèmes de haute altitude. En consultation, nos professionnels évaluent votre itinéraire et votre santé, puis peuvent vous prescrire une médication préventive.',
          en: 'For any stay with nights at 2,500 m or higher, the INSPQ recommends offering a prescription for acute mountain sickness, and from 3,500 m, for high-altitude edema. During the consultation, our professionals assess your itinerary and your health, then can prescribe preventive medication.',
        },
        cta: { label: { fr: 'Prendre rendez-vous', en: 'Book an appointment' }, href: booking },
        asideTitle: { fr: 'À apporter :', en: 'What to bring:' },
        items: [
          { fr: 'Votre itinéraire et les altitudes où vous dormirez', en: 'Your itinerary and the altitudes where you will sleep' },
          { fr: 'La liste de vos problèmes de santé', en: 'The list of your health conditions' },
          { fr: 'La liste des médicaments que vous prenez', en: 'The list of medications you take' },
        ],
      },
      {
        type: 'cards',
        tagline: { fr: 'Sur place', en: 'On site' },
        title: { fr: 'Si des symptômes apparaissent', en: 'If symptoms appear' },
        columns: 3,
        cards: [
          {
            title: { fr: 'Y penser', en: 'Think of it' },
            text: {
              fr: '<p>En altitude, considérez tout symptôme comme un possible syndrome de haute altitude. Prévenez votre groupe et ne restez jamais seul.</p>',
              en: '<p>At altitude, treat any symptom as a possible high-altitude illness. Tell your group and never stay alone.</p>',
            },
          },
          {
            title: { fr: 'Ne pas monter', en: 'Don’t go higher' },
            text: {
              fr: '<p>Tant que vous avez des symptômes, ne continuez pas l’ascension et ne dormez pas plus haut.</p>',
              en: '<p>As long as you have symptoms, do not keep climbing and do not sleep higher.</p>',
            },
          },
          {
            title: { fr: 'Redescendre', en: 'Go down' },
            text: {
              fr: '<p>Descendez si les symptômes persistent ou s’aggravent malgré le traitement. Devant un œdème cérébral ou pulmonaire, la descente d’au moins 1 000 m est impérative.</p>',
              en: '<p>Go down if symptoms persist or worsen despite treatment. With cerebral or pulmonary edema, descending at least 1,000 m is essential.</p>',
            },
          },
        ],
      },
      {
        type: 'cards',
        tagline: { fr: 'Situations particulières', en: 'Special situations' },
        title: { fr: 'Enfants, grossesse et problèmes de santé', en: 'Children, pregnancy and health conditions' },
        columns: 3,
        tone: 'soft',
        cards: [
          {
            title: { fr: 'Enfants', en: 'Children' },
            text: {
              fr: '<p>Les très jeunes enfants peuvent avoir du mal à exprimer leurs symptômes : surveillez-les de près. La haute altitude est contre-indiquée chez les bébés de moins de 6 semaines.</p>',
              en: '<p>Very young children may have trouble expressing their symptoms: watch them closely. High altitude is not recommended for babies under 6 weeks.</p>',
            },
          },
          {
            title: { fr: 'Grossesse', en: 'Pregnancy' },
            text: {
              fr: '<p>Évitez les séjours à 2 500 m ou plus au troisième trimestre ou si la grossesse est à risque.</p>',
              en: '<p>Avoid stays at 2,500 m or higher in the third trimester or if the pregnancy is high-risk.</p>',
            },
          },
          {
            title: { fr: 'Problèmes de santé', en: 'Health conditions' },
            text: {
              fr: '<p>Certaines maladies du cœur, des poumons ou du sang, l’apnée du sommeil ou le diabète demandent une évaluation avant le départ ; certaines contre-indiquent la haute altitude.</p>',
              en: '<p>Some heart, lung or blood conditions, sleep apnea or diabetes call for an assessment before you leave; some rule out high altitude.</p>',
            },
          },
        ],
      },
      { type: 'clinics' },
      { type: 'booking' },
    ],
  },

  // ---- À propos (replaces the imported page) -----------------------------------------------------------------
  // The client's choices (2026-12-01): their timeline image, the two founders only, why choose us, the link with
  // Priveo; no stats. Founders' bios from the old « À propos » page; Priveo's description from priveosante.com
  // « À propos » (read 2026-12-01). Client's edits (2026-12-01): no Vaudreuil, no 2012 North Shore or 2023 Laval; Blainville opened in 2026. `future` greys a planned milestone (none now).
  {
    route: { fr: '/a-propos/', en: '/en/about-us/' },
    hero: {
      tagline: { fr: 'À propos', en: 'About us' },
      title: { fr: 'À propos du Groupe Santé Voyage', en: 'About Groupe Santé Voyage' },
      description: {
        fr: 'Depuis 1997, nos médecins et infirmières spécialisées en santé-voyage et en vaccination vous accompagnent dans nos quatre cliniques de Montréal, Laval, Longueuil et Blainville.',
        en: 'Since 1997, our doctors and nurses specializing in travel health and vaccination have been helping you at our four clinics in Montreal, Laval, Longueuil and Blainville.',
      },
      image: { src: '/images/home/travel-main.jpg', width: 1200, height: 800, alt: { fr: 'Voyageur qui consulte une carte avant une randonnée', en: 'Traveller looking at a map before a hike' } },
    },
    blocks: [
      {
        type: 'timeline',
        tagline: { fr: 'Notre histoire', en: 'Our story' },
        title: { fr: 'Au service des voyageurs depuis 1997', en: 'Serving travellers since 1997' },
        eras: [
          {
            tone: 'gsv',
            logo: { src: '/wp-content/uploads/2023/08/Logo_GSV_FR.png', alt: { fr: 'Groupe Santé Voyage', en: 'Groupe Santé Voyage' }, width: 350, height: 175 },
            items: [
              { year: '1997', text: { fr: 'Fondation du Groupe Santé Voyage', en: 'Groupe Santé Voyage is founded' } },
              { year: '2010', text: { fr: 'Ouverture du 1er point de service à Montréal', en: 'First point of service opens in Montreal' } },
              { year: '2011', text: { fr: '1re conférence du Colloque Bleu', en: 'First Colloque Bleu conference' } },
            ],
          },
          {
            tone: 'priveo',
            label: { fr: 'propulsé par', en: 'powered by' },
            logo: { src: '/wp-content/uploads/2023/08/PriveoSanteLogo.svg', alt: { fr: 'Priveo Santé', en: 'Priveo Santé' }, width: 125, height: 42 },
            items: [
              { year: '2024', text: { fr: 'Nouvelle clinique à Longueuil', en: 'New clinic in Longueuil' } },
              { year: '2025', text: { fr: 'Nouvelle clinique à Montréal', en: 'New clinic in Montreal' } },
              { year: '2026', text: { fr: 'Nouvelle clinique à Blainville', en: 'New clinic in Blainville' } },
            ],
          },
        ],
      },
      {
        type: 'people',
        tagline: { fr: 'Nos fondateurs', en: 'Our founders' },
        title: { fr: 'Des médecins engagés en santé des voyageurs', en: 'Doctors committed to travellers’ health' },
        people: [
          {
            name: { fr: 'Dr Martin Brizard', en: 'Dr. Martin Brizard' },
            role: { fr: 'Fondateur du Groupe Santé Voyage', en: 'Founder of Groupe Santé Voyage' },
            text: {
              fr: 'Il a fondé le Groupe Santé Voyage en 1997. Médecin de famille depuis 1987, il est aussi codirecteur scientifique du Colloque Bleu.',
              en: 'He founded Groupe Santé Voyage in 1997. A family doctor since 1987, he is also scientific co-director of the Colloque Bleu.',
            },
            image: '/wp-content/uploads/2023/12/martin-brizard-img.jpg',
          },
          {
            name: { fr: 'Dre Dominique Tessier', en: 'Dr. Dominique Tessier' },
            role: { fr: 'Directrice médicale', en: 'Medical director' },
            text: {
              fr: 'Médecin de famille, elle a mis sur pied le Colloque Bleu, un congrès annuel sur la santé des voyageurs et les immunisations pour les médecins, infirmières et pharmaciens.',
              en: 'A family doctor, she set up the Colloque Bleu, an annual conference on travellers’ health and immunization for doctors, nurses and pharmacists.',
            },
            image: '/wp-content/uploads/2023/12/dominique-tessier-img.jpg',
          },
        ],
      },
      {
        type: 'highlights',
        tagline: { fr: 'Pourquoi nous choisir', en: 'Why choose us' },
        title: { fr: 'Une seule clinique pour préparer votre voyage', en: 'One clinic to prepare your trip' },
        items: [
          { icon: 'users', label: { fr: 'Médecins et infirmières spécialisées en santé-voyage', en: 'Doctors and nurses specializing in travel health' } },
          { icon: 'syringe', label: { fr: 'Tous les vaccins, couverts ou non par la RAMQ', en: 'All vaccines, covered by the RAMQ or not' } },
          { icon: 'plane', label: { fr: 'Départs de dernière minute', en: 'Last-minute departures' } },
          { icon: 'map-pin', label: { fr: 'Quatre cliniques et la télémédecine', en: 'Four clinics and telemedicine' } },
          { icon: 'check-circle', label: { fr: 'Une médecin en santé-voyage, sans frais au besoin', en: 'A travel health doctor, at no charge if needed' } },
        ],
      },
      {
        type: 'callout',
        image: '/images/clinics/reception.jpg',
        badge: { fr: 'Propulsé par Priveo', en: 'Powered by Priveo' },
        title: { fr: 'Le Groupe Santé Voyage et Priveo Santé', en: 'Groupe Santé Voyage and Priveo Santé' },
        text: {
          fr: 'Priveo Santé est une clinique médicale privée fondée sur l’héritage et l’expertise du Groupe Santé Voyage, une référence en santé pour les voyageurs et en vaccination depuis 1997. En plus de la santé-voyage et de la vaccination, Priveo Santé offre des soins de première ligne et des soins spécialisés.',
          en: 'Priveo Santé is a private medical clinic founded on the heritage and expertise of Groupe Santé Voyage, a reference in travel health and vaccination since 1997. Besides travel health and vaccination, Priveo Santé offers primary care and specialized care.',
        },
        cta: { label: { fr: 'Découvrir Priveo Santé', en: 'Discover Priveo Santé' }, href: { fr: 'https://priveosante.com/', en: 'https://priveosante.com/en/' } },
        asideTitle: { fr: 'Aussi chez Priveo Santé :', en: 'Also at Priveo Santé:' },
        items: [
          { fr: 'Urgences mineures', en: 'Minor emergencies' },
          { fr: 'Renouvellement de médicaments', en: 'Prescription refills' },
          { fr: 'Bilan de santé', en: 'Health assessment' },
          { fr: 'Pédiatrie', en: 'Pediatrics' },
        ],
      },
      { type: 'testimonials' },
      { type: 'clinics' },
      { type: 'booking' },
    ],
  },

];

export const serviceCopy: Record<Lang, { more: string; price: (p: string) => string; book: string }> = {
  fr: { more: 'Voir la fiche', price: (p) => `Prix : ${p}`, book: 'Prendre rendez-vous' },
  en: { more: 'See the page', price: (p) => `Price: ${p}`, book: 'Book an appointment' },
};
