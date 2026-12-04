import type {Locale} from '~/lib/i18n/locale';

/**
 * The "product details" tabs of a product page — description, material, size
 * guide — per product handle. Taken only from the description the owner
 * wrote on the product in Shopify, never invented: English as written there,
 * French a faithful translation. A product missing here, or a tab missing for
 * a product, shows « À COMPLÉTER » (products.$handle.tsx).
 */
type Sheet = {description?: string; material?: string; sizeGuide?: string};

const SHEETS: Record<string, Record<Locale, Sheet>> = {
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
