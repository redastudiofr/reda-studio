/**
 * The code the welcome pop-up hands out: -10% (REDA10, the same code as the
 * PromoPopup that shows instead while Notion is not configured). One constant, read only by the
 * /newsletter route — the pop-up displays whatever code the server returns, so
 * the code shown and the code recorded in Notion can never drift apart.
 *
 * It must also exist as an active discount in Shopify Admin → Discounts, or
 * checkout will refuse it: see docs/emails-newsletter.md.
 */
export const NEWSLETTER_PROMO_CODE = 'REDA10';

/**
 * Set by the server once a phone number is safely stored, and read by the
 * pop-up to never ask that visitor again. Not HttpOnly on purpose — it holds
 * nothing but "1", and the pop-up needs to see it.
 */
export const PROMO_SIGNUP_COOKIE = 'reda_promo_signup';

/**
 * Master switch for the pop-up. Off: it is never shown, whatever the Notion
 * configuration — turned off at the shop's request while the Notion link is
 * being sorted out. Set back to `true` to bring it back; nothing else changes.
 */
// Coupé le 1er décembre 2026 : sur Oxygen, NOTION_PHONE_DATABASE_ID pointe
// vers une base que l'intégration ne trouve pas (réponse Notion 404). À
// remettre à true une fois la nouvelle base branchée et un envoi testé
// (docs/emails-newsletter.md).
export const PROMO_POPUP_ACTIVE = false;
