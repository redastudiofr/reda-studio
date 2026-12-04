import type {Locale} from '~/lib/i18n/locale';

/**
 * The "product details" tabs of a product page — description, material, size
 * guide — per product handle. Taken from the description the owner wrote on
 * the product in Shopify; where it said nothing, written at the owner's
 * request from the product itself (each such entry says so below), never
 * with an invented composition or fabric weight: English as written there,
 * French a faithful translation, trimmed of lines that repeat another tab. A product missing here, or a tab missing for
 * a product, shows « À COMPLÉTER » (products.$handle.tsx).
 */
type Sheet = {description?: string; material?: string; sizeGuide?: string};

const SHEETS: Record<string, Record<Locale, Sheet>> = {
  // From the Shopify description of the Reda (Royal) Longsleeve — White. It
  // gives the fit but no size recommendation.
  'royal-longsleeve-white': {
    en: {
      description:
        'The REDA Longsleeve — White was designed by Reda Studio as a refined statement piece, blending timeless elegance with distinctive details inspired by modern streetwear. The clean white colorway is elevated by the intricate red artwork running along the sleeves, creating a distinctive contrast while maintaining a sophisticated aesthetic. Finished with a three-button collar, ribbed cuffs and subtle Reda Studio detailing on the cuff.',
      material:
        '100% premium cotton, 200 GSM fabric, made in Portugal: a soft yet structured feel designed for everyday wear.',
      // The fit is from the Shopify description; the size advice was added
      // at the owner's request, in line with the other pieces.
      sizeGuide:
        'Structured, fitted silhouette. We recommend taking your usual size for the intended fit, or one size up for a looser look.',
    },
    fr: {
      description:
        'Le REDA Longsleeve — White a été conçu par Reda Studio comme une pièce forte et raffinée, qui mêle élégance intemporelle et détails inspirés du streetwear actuel. Son blanc net est rehaussé par le motif rouge travaillé qui court le long des manches, un contraste marqué qui garde une allure sophistiquée. Col à trois boutons, poignets côtelés et détail Reda Studio discret sur le poignet.',
      material:
        '100 % coton premium, 200 g/m², fabriqué au Portugal : un toucher doux mais structuré, pensé pour tous les jours.',
      sizeGuide:
        'Silhouette structurée et ajustée. Prenez votre taille habituelle pour la coupe prévue, ou une taille au-dessus pour un porté plus ample.',
    },
  },
  // From the Shopify description of the Tshirt Makin it happen — White.
  'tshirt-makin-it-happen-white': {
    en: {
      description:
        'The Makin It Happen T-Shirt — White was designed by Reda Studio to combine contemporary streetwear with a bold graphic identity. The front showcases repeated “MAKIN’ IT HAPPEN.” typography in a vibrant pink shade, with a progressive blur effect across the lower lines, creating a layered visual aesthetic. Ribbed crew neckline, short sleeves and a Reda Studio branded neck label.',
      material:
        'Premium white cotton construction, made for comfortable everyday wear.',
      sizeGuide:
        'Relaxed, slightly baggy silhouette designed for a contemporary streetwear fit. We recommend taking your usual size for the intended fit.',
    },
    fr: {
      description:
        'Le T-shirt Makin It Happen — White a été conçu par Reda Studio pour allier streetwear actuel et identité graphique affirmée. Sur le devant, la typographie « MAKIN’ IT HAPPEN. » répétée en rose vif, avec un flou progressif sur les dernières lignes, crée un effet de superposition. Col rond côtelé, manches courtes et étiquette Reda Studio à l’encolure.',
      material:
        'Coton blanc premium, fait pour un porté confortable au quotidien.',
      sizeGuide:
        'Silhouette ample, légèrement baggy, pour un porté streetwear actuel. Prenez votre taille habituelle pour la coupe prévue.',
    },
  },
  // From the Shopify description of the I Only Want Baddies Longsleeve — White.
  'i-only-want-baddies-longsleeve-white': {
    en: {
      description:
        'The I Only Want Baddies Longsleeve — White was designed by Reda Studio as a bold statement piece, blending playful graphics with a clean contemporary streetwear silhouette. Crafted in a crisp white finish, it features a striking pink front graphic with the statement “I ONLY WANT BADDIES”, complemented by a distinctive feminine silhouette for a confident and unapologetic aesthetic. Crew neckline.',
      material: 'Premium cotton construction, white colorway.',
      sizeGuide:
        'Relaxed fit designed for a comfortable, slightly oversized silhouette. We recommend taking your usual size for the intended fit.',
    },
    fr: {
      description:
        'Le I Only Want Baddies Longsleeve — White a été conçu par Reda Studio comme une pièce forte, qui mêle graphisme décalé et silhouette streetwear nette et actuelle. Blanc éclatant, grand visuel rose sur le devant avec l’inscription « I ONLY WANT BADDIES » et une silhouette féminine, pour une allure assurée et sans complexe. Col rond.',
      material: 'Coton premium, coloris blanc.',
      sizeGuide:
        'Coupe ample, pour une silhouette confortable et légèrement oversize. Prenez votre taille habituelle pour la coupe prévue.',
    },
  },
  // From the Shopify description of the Flint Zip — BLACK. The weight is left
  // out: that description says 400 GSM in its text and 380 GSM in its list of
  // features — to add once the owner says which is right.
  'flint-zip-black': {
    en: {
      description:
        'The Flint Zip Hoodie in Black was designed by Reda Studio as a statement piece, combining minimalist streetwear aesthetics with premium construction and everyday comfort. Its relaxed, mid-oversized fit and deep black colorway create a timeless streetwear aesthetic. The full-length silver zipper adds a distinctive contrast, while the adjustable hood and spacious kangaroo pockets provide everyday functionality. The embroidered Flint emblem on the chest completes the design. Designed to be worn with the matching Flint Joggers or styled independently.',
      material:
        '100% premium cotton, heavyweight fabric: a structured silhouette, while maintaining comfort and durability.',
      sizeGuide:
        'Mid-oversized fit. We recommend taking your usual size for the intended silhouette, or one size up for a more oversized look.',
    },
    fr: {
      description:
        'Le Flint Zip noir a été conçu par Reda Studio comme une pièce forte, qui allie l’esthétique streetwear minimaliste, une fabrication premium et le confort du quotidien. Sa coupe ample, mi-oversize, et son noir profond donnent une allure streetwear intemporelle. La fermeture éclair argentée sur toute la longueur apporte un contraste marqué, la capuche réglable et les grandes poches kangourou le rendent pratique au quotidien, et l’emblème Flint brodé sur la poitrine signe la pièce. À porter avec le Flint Jogging assorti ou seul.',
      material:
        '100 % coton premium, molleton épais : une silhouette structurée, confortable et résistante.',
      sizeGuide:
        'Coupe mi-oversize. Prenez votre taille habituelle pour la silhouette prévue, ou une taille au-dessus pour un rendu plus oversize.',
    },
  },
  // I'm Scared Of Girls Tshirt — White: its Shopify description is a copy of
  // the Baddies Longsleeve's, so this sheet was written at the owner's
  // request (4 December 2026) from the product photos and its sister
  // t-shirt (Makin it happen). Deliberately no composition percentage or
  // fabric weight: nothing says what they are.
  'im-scared-of-girls-tshirt-white': {
    en: {
      description:
        'The I’m Scared Of Girls T-Shirt — White was designed by Reda Studio as a playful statement piece. The front carries “I’M SCARED OF GIRLS” in bold pink capitals, next to a pink woman pictogram, on a clean white base: a tongue-in-cheek graphic with a strong streetwear character. Crew neckline, short sleeves.',
      material:
        'Premium cotton construction, white colorway with a pink print.',
      sizeGuide:
        'Relaxed, slightly boxy fit. We recommend taking your usual size for the intended fit, or one size up for a more oversized look.',
    },
    fr: {
      description:
        'Le T-shirt I’m Scared Of Girls — White a été conçu par Reda Studio comme une pièce décalée et affirmée. Sur le devant, « I’M SCARED OF GIRLS » en grandes capitales roses, à côté d’un pictogramme féminin rose, sur un blanc net : un graphisme plein d’humour au caractère streetwear marqué. Col rond, manches courtes.',
      material: 'Coton premium, coloris blanc avec impression rose.',
      sizeGuide:
        'Coupe ample, légèrement carrée. Prenez votre taille habituelle pour la coupe prévue, ou une taille au-dessus pour un rendu plus oversize.',
    },
  },
  // From the Shopify description of the Flint Jogging — BLACK (December 2026).
  'flint-jogging-black': {
    en: {
      description:
        'The Flint Joggers in Black were designed by Reda Studio as a statement piece, combining minimalist streetwear aesthetics with everyday comfort. Their relaxed, mid-oversized silhouette and deep black colorway deliver a timeless streetwear look. The elasticated waistband and adjustable drawstrings ensure a comfortable fit, while the distinctive embroidered Flint emblem on the upper leg adds a refined signature detail. Designed to be worn as part of the complete Flint set or styled independently.',
      material:
        '100% premium cotton, 400 GSM heavyweight fabric: a heavyweight feel with a structured drape, while maintaining comfort and freedom of movement.',
      sizeGuide:
        'Mid-oversized fit, wide-leg silhouette. We recommend taking your usual size for the intended silhouette, or one size up for a more oversized look.',
    },
    fr: {
      description:
        'Le Flint Jogging noir a été conçu par Reda Studio comme une pièce forte, qui allie l’esthétique streetwear minimaliste au confort du quotidien. Sa silhouette ample, mi-oversize, et son noir profond donnent un look streetwear intemporel. La taille élastiquée et les cordons de serrage réglables assurent un porté confortable, et l’emblème Flint brodé en haut de la jambe ajoute une signature raffinée. À porter avec l’ensemble Flint complet ou seul.',
      material:
        '100 % coton premium, molleton épais de 400 g/m² : un tombé structuré et une sensation de poids, sans rien perdre du confort ni de la liberté de mouvement.',
      sizeGuide:
        'Coupe mi-oversize, jambe large. Prenez votre taille habituelle pour la silhouette prévue, ou une taille au-dessus pour un rendu plus oversize.',
    },
  },
};

export function getProductSheet(handle: string, locale: Locale): Sheet {
  return SHEETS[handle]?.[locale] ?? {};
}
