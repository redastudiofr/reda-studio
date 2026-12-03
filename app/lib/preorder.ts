/**
 * Pre-order / waitlist — see docs/preorder-royal-longsleeve.md for the full
 * picture. Everything that scopes the feature to products lives here.
 *
 * Since 3 December 2026, at the owner's request: every piece on sale except
 * the Royal Longsleeve — White (white with red embroidery) is pre-order only.
 * Their page shows a "pre-order" button that asks for an email instead of
 * add-to-cart; each sign-up is e-mailed to the owner and kept in Shopify
 * Admin → Customers (app/routes/preorder.tsx).
 */
export const PREORDER_PRODUCT_HANDLES: readonly string[] = [
  'tshirt-makin-it-happen-white',
  'i-only-want-baddies-longsleeve-white',
  'im-scared-of-girls-tshirt-white',
  // Le Flint Jogging et le Flint Zip noirs, nouveaux et sans stock, en
  // précommande dès leur arrivée sur le site.
  'flint-jogging-black',
  'flint-zip-black',
];

export function isPreorderHandle(handle: string): boolean {
  return PREORDER_PRODUCT_HANDLES.includes(handle);
}

/**
 * These products' variant ids — checked in app/routes/cart.tsx so a request
 * crafted straight against the cart action (bypassing the buy box, which
 * never renders an add-to-cart control for them) still can't add one.
 *
 * Hardcoded rather than looked up, so a normal add-to-cart for every other
 * product never pays for an extra query. If a size is ever added to one of
 * these products, add its id here too: Shopify Admin → Products → the
 * product → Variants → the number at the end of the variant's URL.
 */
export const PREORDER_BLOCKED_VARIANT_IDS = new Set<string>([
  // Tshirt Makin it happen — White
  '55608539283795', // XS
  '55608539316563', // S
  '55608539349331', // M
  '55608539382099', // L
  '55608539414867', // XL
  // I Only Want Baddies Longsleeve — White
  '54864562946387', // S
  '54864562979155', // M
  '54864563011923', // L
  '54864563044691', // XL
  // I'm Scared Of Girls Tshirt — White
  '54804960608595', // S
  '54804960641363', // M
  '54804960674131', // L
  '54804960706899', // XL
  // Flint Jogging — BLACK
  '56186961789267', // XS
  '56186961822035', // S
  '56186961854803', // M
  '56186961887571', // L
  '56186961920339', // XL
  // Flint Zip — BLACK
  '56186932429139', // XS
  '56186932461907', // S
  '56186932494675', // M
  '56186932527443', // L
  '56186932560211', // XL
]);

/**
 * Whether a cart line's merchandise id — a full Shopify id,
 * gid://shopify/ProductVariant/123 — is one of the blocked variants. The set
 * holds the bare numbers: comparing the two as they were never matched.
 */
export function isPreorderVariant(merchandiseId: string): boolean {
  const numeric = merchandiseId.split('/').pop() ?? merchandiseId;
  return PREORDER_BLOCKED_VARIANT_IDS.has(numeric);
}

/**
 * The discount promised to waitlist members once this product actually
 * launches. Only a constant, referenced nowhere that sends it automatically
 * — see docs/preorder-royal-longsleeve.md for how to run that campaign by
 * hand, once, when the piece is actually ready to sell.
 */
export const PREORDER_LAUNCH_PROMO_CODE = 'ROYALVIP10';

/**
 * The tag a waitlist sign-up gets in Shopify Admin → Customers: one per
 * product, so the people waiting for a given piece are found by filtering on
 * it. Every sign-up also carries the plain `preorder` tag.
 */
export function preorderCustomerTag(handle: string): string {
  return `preorder-${handle}`;
}
