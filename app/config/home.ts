/**
 * The homepage, section by section, top to bottom.
 *
 * Reorder, remove or duplicate entries to change the page — no component code
 * to touch. Every product shown comes from Shopify:
 *
 * - `collection` is a collection handle from Shopify Admin → Products →
 *   Collections (the last part of the collection's URL, e.g. "new-arrivals").
 * - When that collection does not exist (yet), `fallbackSort` fills the
 *   section with real products sorted by Shopify instead; with no fallback
 *   the section is simply not shown.
 *
 * Texts accept either one string, or `{en, fr}` for the two site languages.
 *
 * Images are optional. Drop your photos in `public/brand/` and point
 * `image.desktop` / `image.mobile` at them (e.g. '/brand/hero-desktop.jpg').
 * Without an image, the hero and editorial blocks use a typographic layout.
 */
import type {Localized} from '~/lib/i18n/localized';
import {LEGAL} from '~/config/legal';

export type HomeImage = {
  /** Landscape crop, shown from tablet width upwards. */
  desktop: string;
  /** Portrait crop for phones. Falls back to `desktop`. */
  mobile?: string;
  /**
   * [width, height] of each file. When set, a text-free hero takes the
   * photo's own ratio instead of filling the screen: the image is shown
   * whole — no crop, no forced enlargement.
   */
  desktopSize?: [number, number];
  mobileSize?: [number, number];
  alt: Localized;
};

export type HomeLink = {label: Localized; to: string};

export type ProductSort = 'newest' | 'best-selling';

/** Texts of the countdown to the next drop (date: app/config/launch.ts). */
export type CountdownCopy = {
  label: Localized;
  /** Shown instead of the figures once the launch time is reached. */
  endedLabel: Localized;
  units: {
    days: Localized;
    hours: Localized;
    minutes: Localized;
    seconds: Localized;
  };
};

export type HomeSection = (
  | {
      type: 'hero';
      eyebrow?: Localized;
      /** Omit for no visible title (the logo stays in the header only). */
      title?: Localized;
      text?: Localized;
      image?: HomeImage;
      cta?: HomeLink;
      secondaryCta?: HomeLink;
      /** Countdown to LAUNCH.date, between the text and the button. */
      countdown?: CountdownCopy;
      /** 'dark': black text and buttons, for a light photo (no veil). */
      tone?: 'light' | 'dark';
    }
  | {
      /** A row or grid of product cards. */
      type: 'products';
      title: Localized;
      collection?: string;
      fallbackSort?: ProductSort;
      /** How many products; 'all' shows every product Shopify has. */
      limit?: number | 'all';
      layout?: 'rail' | 'grid';
      /** "view all" link; defaults to the collection's own page. */
      link?: HomeLink;
    }
  | {
      /** A large collection banner followed by a rail of its products. */
      type: 'feature';
      collection: string;
      /** Defaults to the collection's own image in Shopify. */
      image?: HomeImage;
      limit?: number;
    }
  | {
      /** Tiles of every Shopify collection, each with its Shopify image. */
      type: 'collections';
      title: Localized;
      /** 'slider' (default): a row of cards; 'tiles': large full-width tiles. */
      layout?: 'slider' | 'tiles';
      /**
       * Show only these collections, in this order (title or handle; case,
       * spaces and hyphens ignored: "T-shirt" = "tshirt"). The others are
       * only hidden from this slider — still in Shopify, still on
       * /collections. Remove the list to show every collection again.
       */
      only?: string[];
    }
  | {
      /**
       * Tiles of the brand collections (handle "marque-…", see
       * NAVIGATION.brandHandlePrefix). Hidden while no brand exists.
       */
      type: 'brands';
      title: Localized;
    }
  | {
      /** Photo + text, or text alone. */
      type: 'editorial';
      eyebrow?: Localized;
      title: Localized;
      text: Localized;
      image?: HomeImage;
      cta?: HomeLink;
    }
  | {
      /** The pack offer (app/config/promotions.ts). Hidden while it is off. */
      type: 'pack';
    }
  | {
      /**
       * Real customer reviews (Shopify "Review" metaobjects + app/data/
       * reviews.ts, see app/lib/reviews.ts). None yet: "Be the first to review".
       */
      type: 'reviews';
    }
  | {
      /**
       * "Family": a wall of photos in two rows that scroll continuously in
       * opposite directions. Uses `photos` when set; while the list is empty,
       * the shop's own product photos (from Shopify) stand in.
       */
      type: 'family';
      title: Localized;
      text?: Localized;
      photos: FamilyPhoto[];
    }
  | {
      /** Large photo + the brand story, side by side on desktop. */
      type: 'about';
      eyebrow?: Localized;
      title: Localized;
      paragraphs: Localized[];
      image: HomeImage;
      cta?: HomeLink;
    }
  | {
      /** "Need help?": shipping, returns, terms, support (HelpFaq). */
      type: 'faq';
    }
  | {
      /**
       * Products Shopify marks as discounted (compare-at price above the
       * price). Hidden while there are none.
       */
      type: 'sale';
      title: Localized;
      subtitle?: Localized;
      limit?: number;
      link?: HomeLink;
    }
  | {
      /** One product grid per Shopify collection, each with "view all". */
      type: 'collectionGrids';
      /** Products per collection. */
      limit?: number;
    }
  | {
      /** A band of short reassurance cards (icon, title, text). */
      type: 'usps';
      items: {
        icon: 'truck' | 'return' | 'lock' | 'chat';
        title: Localized;
        text: Localized;
      }[];
    }
  | {type: 'newsletter'}
  | {
      /**
       * "Be first": the drop waitlist (e-mail + phone). Sign-ups are saved
       * in Shopify and e-mailed to LAUNCH.notifyEmail (app/config/launch.ts).
       */
      type: 'waitlist';
      title: Localized;
      text: Localized;
      submitLabel: Localized;
    }
) & {
  /**
   * true: the section is not rendered, nor its data loaded — its code and
   * content stay here, ready to come back by removing the flag.
   */
  hidden?: boolean;
};

/**
 * A photo of the "family" wall. Put the file in public/brand/family/ and
 * only use photos you own or have the wearer's permission to publish.
 */
export type FamilyPhoto = {src: string; alt: Localized};

/** The community photos (public/brand/family/), in display order. */
const FAMILY_PHOTOS: FamilyPhoto[] = [
  {
    src: '/brand/family/01.webp',
    alt: 'chloeestr in a black CY tracksuit, Paris',
  },
  {src: '/brand/family/03.webp', alt: 'Stacyhrf in a grey CY set, New York'},
  {
    src: '/brand/family/04.webp',
    alt: 'muruafit_ in a black CY zip and jogging, Toulouse',
  },
  {
    src: '/brand/family/05.webp',
    alt: 'paauuul_ in black CY with two dogs, Toulouse',
  },
  {
    src: '/brand/family/06.webp',
    alt: 'Rach.K_ in a black CY zip and jogging, New York',
  },
  {
    src: '/brand/family/07.webp',
    alt: 'Alan__ot in a black CY tracksuit, London',
  },
  {
    src: '/brand/family/08.webp',
    alt: 'muruafit_ in CY by a graffiti wall, Toulouse',
  },
];

export const HOME_SECTIONS: HomeSection[] = [
  {
    type: 'hero',
    // Light photo: black text and buttons over it.
    tone: 'dark',
    image: {
      // Two different photos, one per format — not one photo cropped twice.
      desktop: '/brand/hero-desktop-chair.webp',
      mobile: '/brand/hero-mobile-chair.webp',
      // Native pixel sizes: each format is shown whole, at its own ratio.
      desktopSize: [1665, 944],
      mobileSize: [940, 1672],
      alt: {
        en: 'Grey zip hoodie and raw denim, worn sitting on a metal chair in a white studio',
        fr: 'Hoodie zippé gris et jean brut, porté assis sur une chaise en métal dans un studio blanc',
      },
    },
    title: {
      en: 'The new collection is here',
      fr: 'La nouvelle collection est là',
    },
    text: {
      en: 'Minimal pieces, made to last.',
      fr: 'Des pièces minimalistes, pensées pour durer.',
    },
    cta: {label: {en: 'Shop now', fr: 'Découvrir'}, to: '/collections/all'},
    secondaryCta: {
      label: {en: 'Bestsellers', fr: 'Meilleures ventes'},
      to: '/collections/all?sort=best-selling',
    },
  },
  {
    // Hidden for now: remove `hidden` to bring the drop waitlist back.
    hidden: true,
    type: 'waitlist',
    title: 'BE FIRST.',
    text: {
      en: '30 pieces. One drop. Sign up to be among the first to hear when Reda Studio launches.',
      fr: '30 pièces. Un seul drop. Inscris-toi pour être parmi les premiers informés du lancement de Reda Studio.',
    },
    submitLabel: {
      en: 'JOIN THE WAITLIST',
      fr: 'REJOINDRE LA LISTE D’ATTENTE',
    },
  },
  {
    // on.com "Voir": tall tiles of the Shopify collections, label on the photo.
    type: 'collections',
    title: {en: 'Shop by category', fr: 'Voir'},
  },
  {
    type: 'products',
    title: {en: 'New in', fr: 'Nouveautés'},
    fallbackSort: 'newest',
    limit: 12,
    link: {
      label: {en: 'View all', fr: 'Tout voir'},
      to: '/collections/all',
    },
  },
  {
    type: 'products',
    title: {en: 'Bestsellers', fr: 'Meilleures ventes'},
    fallbackSort: 'best-selling',
    limit: 12,
    link: {
      label: {en: 'View all', fr: 'Tout voir'},
      to: '/collections/all?sort=best-selling',
    },
  },
  {
    type: 'about',
    eyebrow: {en: 'Our story', fr: 'Notre histoire'},
    title: 'Reda Studio.',
    paragraphs: [
      {
        en: 'Reda Studio is an independent brand. No big group behind it, no shortcuts: just an idea, and the work it takes to make it real.',
        fr: 'Reda Studio est une marque indépendante. Pas de grand groupe derrière, pas de raccourci : juste une idée, et le travail pour la faire exister.',
      },
      {
        en: 'We make it for the ones who keep moving. Those building their own path, looking further than next season, and not waiting for anyone to open the door.',
        fr: 'On la fait pour ceux qui avancent. Ceux qui construisent leur propre chemin, qui voient plus loin que la prochaine saison et qui n’attendent pas qu’on leur ouvre la porte.',
      },
      {
        en: 'Our streetwear is minimal by choice. Clean cuts, a strong identity, details you notice up close. Few pieces, each one made to last.',
        fr: 'Notre streetwear est minimaliste par choix. Des coupes nettes, une identité affirmée, des détails qu’on remarque de près. Peu de pièces, chacune pensée pour durer.',
      },
    ],
    image: {
      desktop: '/brand/about-street.webp',
      alt: {
        en: 'White waffle henley with red embroidered sleeves and raw denim, worn in the street',
        fr: 'Henley gaufré blanc aux manches brodées de rouge et jean brut, porté dans la rue',
      },
    },
    cta: {
      label: {en: 'Read our story', fr: 'Lire notre histoire'},
      to: '/about',
    },
  },
  {type: 'reviews'},
  {
    // One grid per Shopify collection (appears as soon as one has products).
    type: 'collectionGrids',
    limit: 8,
  },
  {
    type: 'usps',
    items: [
      {
        icon: 'truck',
        title: {en: 'Tracked shipping', fr: 'Livraison suivie'},
        text: {
          en: 'Delivery times on the shipping page',
          fr: 'Délais sur la page livraison',
        },
      },
      {
        icon: 'return',
        title: {
          en: `${LEGAL.returnDays}-day returns`,
          fr: `Retours sous ${LEGAL.returnDays} jours`,
        },
        text: {
          en: 'Exchange or refund, see the returns page',
          fr: 'Échange ou remboursement, voir la page retours',
        },
      },
      {
        icon: 'lock',
        title: {en: 'Secure payment', fr: 'Paiement sécurisé'},
        text: {
          en: 'Encrypted checkout by Shopify',
          fr: 'Paiement chiffré par Shopify',
        },
      },
      {
        icon: 'chat',
        title: {en: 'Customer service', fr: 'Service client'},
        text: {
          en: 'Write to us from the contact page',
          fr: 'Écris-nous depuis la page contact',
        },
      },
    ],
  },
  {type: 'faq'},
  {
    hidden: true,
    type: 'brands',
    title: {en: 'Our labels', fr: 'Nos marques'},
  },
  {
    // Hidden for now (not rendered, no data loaded). Remove `hidden` to
    // bring the community wall back exactly as it was.
    hidden: true,
    type: 'family',
    title: 'Community',
    text: {
      en: 'Our selection, worn on the street.',
      fr: 'Notre sélection, portée dans la rue.',
    },
    photos: FAMILY_PHOTOS,
  },
  {
    hidden: true,
    type: 'editorial',
    eyebrow: {en: 'The store', fr: 'Le magasin'},
    title: {en: 'Come see us in Nantes.', fr: 'Venez nous voir à Nantes.'},
    text: {
      en: 'Reda Studio store — fill in BRAND.store before showing this section.',
      fr: 'Magasin Reda Studio — renseigner BRAND.store avant d’afficher cette section.',
    },
    cta: {
      label: {en: 'Visit the store', fr: 'Voir le magasin'},
      to: '/about#store',
    },
  },
];
