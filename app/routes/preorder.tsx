import type {Route} from './+types/preorder';
import {isPreorderHandle, preorderCustomerTag} from '~/lib/preorder';
import {normalizePhone} from '~/lib/phone';
import {
  OWNER_NOTIFY_EMAIL,
  sendNotificationEmail,
  STORE_NOTIFICATION_EMAIL,
} from '~/lib/email';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Where each pre-order sign-up is e-mailed: the owner's inbox. */
export const PREORDER_NOTIFY_EMAIL = OWNER_NOTIFY_EMAIL;

/**
 * Resource route behind the "pre-order" button of the pre-order-only
 * products (app/lib/preorder.ts). Takes the customer's e-mail and the product
 * — no order is created, the product isn't for sale yet — and:
 *
 * - forwards it to the store's native customer form, tagged `preorder` and
 *   `preorder-<handle>`: the list lives in Shopify Admin → Customers, with
 *   consent, unsubscribe and deletion already handled there;
 * - e-mails the owner the details (PREORDER_NOTIFY_EMAIL), with a copy to the
 *   store's inbox.
 *
 * The answer says whether the owner's e-mail went out (`notified`), so a test
 * shows at once whether Resend is set up for that address.
 */
export async function action({request, context}: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return Response.json({ok: false}, {status: 405});
  }

  const incoming = await request.formData();
  const email = String(incoming.get('email') || '').trim();
  const phone = normalizePhone(String(incoming.get('phone') || '').trim());
  const handle = String(incoming.get('handle') || '').trim();
  // Shown in the e-mail only; the product itself is checked by its handle.
  const title = String(incoming.get('title') || '')
    .trim()
    .slice(0, 120);
  const size = String(incoming.get('size') || '')
    .trim()
    .slice(0, 60);

  if (!email || !EMAIL_RE.test(email)) {
    return Response.json({ok: false, error: 'email'}, {status: 400});
  }
  // Required, at the owner's request (4 December 2026).
  if (!phone) {
    return Response.json({ok: false, error: 'phone'}, {status: 400});
  }
  if (!isPreorderHandle(handle)) {
    return Response.json({ok: false, error: 'product'}, {status: 400});
  }

  const shopifyBody = new URLSearchParams({
    form_type: 'customer',
    utf8: '✓',
    'contact[tags]': `preorder, ${preorderCustomerTag(handle)}`,
    'contact[email]': email,
  });

  const product = title || handle;
  const subject = `Précommande : ${product}`;
  const text = [
    'Nouvelle précommande sur redastudio.fr',
    '',
    `E-mail du client : ${email}`,
    `Téléphone : ${phone}`,
    `Produit : ${product}`,
    size ? `Taille : ${size}` : null,
    `Page : https://redastudio.fr/products/${handle}`,
    `Date : ${new Date().toLocaleString('fr-FR', {timeZone: 'Europe/Paris'})}`,
    '',
    `Retrouvez toutes les précommandes de ce produit dans Shopify Admin → Clients, balise ${preorderCustomerTag(handle)}.`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  const [shopifyResult, notified] = await Promise.all([
    fetch(`https://${context.env.PUBLIC_STORE_DOMAIN}/contact`, {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: shopifyBody.toString(),
      redirect: 'manual',
    }).then(
      // Accepted only on a 2xx or the 302 Shopify answers a saved form
      // with. Shopify refuses this form from a server with a 403 (checked
      // on 3 December 2026), which used to count as a success.
      (res) => res.ok || (res.status >= 300 && res.status < 400),
      (error: unknown) => {
        console.error('Preorder forward failed', error);
        return false;
      },
    ),
    sendNotificationEmail({
      env: context.env,
      to: PREORDER_NOTIFY_EMAIL,
      subject,
      text,
    }),
    sendNotificationEmail({
      env: context.env,
      to: STORE_NOTIFICATION_EMAIL,
      subject,
      text,
    }),
  ]);

  // Only "on the list" when the sign-up is really kept somewhere: in the
  // owner's inbox, or in Shopify's customer list. Otherwise the visitor sees
  // an error and can try again, rather than a confirmation that saved nothing.
  const ok = notified || shopifyResult;
  if (!ok) console.error('Preorder not saved: no e-mail sent, Shopify refused');
  return Response.json({ok, notified}, {status: ok ? 200 : 502});
}

// Visiting /preorder directly is not meaningful — send them home.
export async function loader() {
  return Response.redirect('/', 302);
}
