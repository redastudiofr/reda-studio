/**
 * Second-piece offer — nouvelle version : 15% off the second Royal Longsleeve
 * (the site's only piece), on the code ROYAL15. The live site runs 30% on
 * REDA1130 from its own branch; see docs/second-item-offer.md.
 *
 * A storefront cannot change a price: what the customer pays is decided by
 * Shopify at cart and checkout. So the offer is driven by a real Shopify
 * discount, and this file only says how to talk about it. The procedure to
 * create that discount is in docs/second-item-offer.md.
 *
 * Everything here is display only. If these figures and the Shopify discount
 * ever disagree, the customer is shown one price and charged another — change
 * both together, never one alone.
 */

/**
 * Percentage taken off the second piece — what the code below is set to in
 * Shopify Admin. The two must always say the same number.
 */
export const SECOND_ITEM_DISCOUNT_PERCENT = 15;

/**
 * The products the offer covers — the ones ROYAL15 applies to in Shopify:
 * every piece on sale, two of them in any mix (checked on real carts on
 * 1 December 2026, once the owner had added the t-shirts to the code: two
 * t-shirts, a t-shirt with a longsleeve, two longsleeves all get it; a
 * single piece does not). The "take two" box shows only on these pages, and
 * only offers these pieces as the second one. Add a handle here only once
 * ROYAL15 covers it in Shopify, checked on a real cart.
 */
// Empty: the offer was removed (10 December 2026), so no product page shows
// the « take two » box. It covered all four pieces before.
export const OFFER_PRODUCT_HANDLES: readonly string[] = [];

export function isOfferProduct(handle: string): boolean {
  return OFFER_PRODUCT_HANDLES.includes(handle);
}

/** Set to false to switch the offer off across the storefront. */
// Off since 10 December 2026: the owner removed the « take two » offer.
export const OFFER_ENABLED = false;

/**
 * This offer's code, exactly as spelled in Shopify — uppercase, no spaces.
 *
 * It belongs to the "take two" box on the product page and to nothing else.
 * The pack has a separate code of its own (`PACK_DISCOUNT_CODE` in
 * ./packOffer.ts), and a basket never carries both: see the cart action.
 *
 * The customer never has to type it — app/routes/cart.tsx attaches it after a
 * line changes — and it is shown so they can recognise and check it.
 *
 * Emptying this switches the storefront to expecting a Shopify *automatic*
 * discount instead, and it stops applying anything itself. Never run a code
 * and an automatic discount for the same offer at once, or the reductions
 * stack.
 */
// Empty since the offer was removed (10 December 2026): the cart attaches
// no second-piece code any more. ROYAL15 is listed as retired below, so a
// basket that still carries it loses it at its next change.
export const OFFER_DISCOUNT_CODE: string = '';

/**
 * Codes this offer ran on before, still possibly sitting on a basket saved in
 * a browser. The cart swaps them for the current code rather than letting the
 * two coexist or taking one for a code the customer typed.
 */
// REDA1130 : le −30 % du site en ligne. Un panier ouvert sur le site en ligne
// puis sur la nouvelle version le porterait encore ; il passe à ROYAL15.
export const RETIRED_OFFER_CODES: string[] = [
  'REDA1120',
  'REDA1130',
  'ROYAL15',
];

/**
 * How many pieces a basket holds before the code goes on: it is a second-piece
 * offer, so a single piece carries no code at all — attached at the second,
 * taken off again if the basket goes back to one.
 */
export const OFFER_MIN_PIECES = 2;

/**
 * Custom cart action: adds the pair's two lines in one request.
 *
 * Kept registered in the cart route even when the offer is off — a browser
 * holding a cached page from when it was on would otherwise submit an action
 * the route no longer knows, and fall through to the "not defined" throw.
 */
export const BUNDLE_ADD_ACTION = 'CustomBundleAdd' as const;

/**
 * What the offer takes off a pair, following Shopify's own rule for
 * "buy X get Y": the reduction lands on the **cheapest** eligible item, not on
 * the one the customer happens to have added second.
 *
 * Used for the product page's estimate. The cart doesn't use it — it reports
 * the figure Shopify actually allocated, so the two can never drift.
 */
export function pairSaving(firstAmount: number, secondAmount: number): number {
  if (!OFFER_ENABLED) return 0;
  const cheapest = Math.min(firstAmount, secondAmount);
  return (cheapest * SECOND_ITEM_DISCOUNT_PERCENT) / 100;
}
