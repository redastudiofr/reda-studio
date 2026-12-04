import type {Route} from './+types/newsletter';
import {normalizePhone} from '~/lib/phone';
import {
  NEWSLETTER_PROMO_CODE,
  PROMO_SIGNUP_COOKIE,
} from '~/lib/newsletterPromo';
import {OWNER_NOTIFY_EMAIL, sendNotificationEmail} from '~/lib/email';

/** Sign-up points allowed to tag themselves, so the tag stays a closed set. */
const SOURCES = new Set(['popup', 'footer']);

const SIGNUP_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/**
 * Resource route behind both sign-up points that give the −10 % code
 * (REDA10): the welcome pop-up and the footer. Both take the e-mail and the
 * phone number, required (4 December 2026, at the owner's request); each
 * sign-up is e-mailed to the owner, and the code is answered only once that
 * e-mail has gone out. The pop-up's Notion database never answered (404), so
 * the e-mail is the record. See codeSignup below.
 */
export async function action({request, context}: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return Response.json({ok: false}, {status: 405});
  }

  const incoming = await request.formData();
  const email = String(incoming.get('contact[email]') || '').trim();
  const rawPhone = String(incoming.get('contact[phone]') || '').trim();
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  // The source is supplied by the browser, so it is matched against a fixed
  // list instead of being trusted as-is.
  const rawSource = String(incoming.get('source') || '').trim();
  const source = SOURCES.has(rawSource) ? rawSource : null;

  const firstName = String(incoming.get('firstName') || '')
    .trim()
    .slice(0, 60);

  if (source === 'popup' || source === 'footer') {
    return codeSignup({
      source,
      email,
      phone,
      rawPhone,
      firstName,
      request,
      context,
    });
  }

  if (!email && !rawPhone) {
    return Response.json(
      {ok: false, error: 'email ou téléphone requis'},
      {status: 400},
    );
  }
  if (rawPhone && !phone) {
    return Response.json(
      {ok: false, error: 'téléphone invalide'},
      {status: 400},
    );
  }

  const accepted = await forwardToShopify({
    context,
    tags: `newsletter${source ? `, newsletter-${source}` : ''}${phone ? ', phone-optin' : ''}`,
    field: phone ? 'phone' : 'email',
    value: phone || email,
  });
  return Response.json({ok: accepted}, {status: accepted ? 200 : 502});
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A sign-up that gives the −10 % code (REDA10), from the pop-up or the
 * footer. Both the e-mail and the phone number are required and checked here
 * (the browser's own check can be bypassed). The sign-up is e-mailed to the
 * owner (OWNER_NOTIFY_EMAIL); the code is handed out only once that e-mail
 * has gone out — never for a sign-up kept nowhere. A copy is also offered to
 * Shopify's customer list, which refuses it from a server today (403), so it
 * is not relied on. The pop-up also gets a cookie, so it never asks again.
 */
async function codeSignup({
  source,
  email,
  phone,
  rawPhone,
  firstName,
  request,
  context,
}: {
  source: 'popup' | 'footer';
  email: string;
  phone: string | null;
  rawPhone: string;
  firstName: string;
  request: Request;
  context: Route.ActionArgs['context'];
}) {
  if (!EMAIL_RE.test(email)) {
    return Response.json({ok: false, error: 'email'}, {status: 400});
  }
  if (!rawPhone || !phone) {
    return Response.json({ok: false, error: 'phone'}, {status: 400});
  }

  const [, notified] = await Promise.all([
    forwardToShopify({
      context,
      tags: `newsletter, newsletter-${source}, phone-optin`,
      field: 'email',
      value: email,
    }),
    sendNotificationEmail({
      env: context.env,
      to: OWNER_NOTIFY_EMAIL,
      subject: `Inscription −10 % : ${email}`,
      text: [
        source === 'popup'
          ? 'Nouvelle inscription au pop-up −10 % sur redastudio.fr'
          : 'Nouvelle inscription aux accès anticipés sur redastudio.fr (pied de page)',
        '',
        `E-mail : ${email}`,
        `Téléphone : ${phone}`,
        firstName ? `Prénom : ${firstName}` : null,
        `Code donné : ${NEWSLETTER_PROMO_CODE}`,
        `Date : ${new Date().toLocaleString('fr-FR', {timeZone: 'Europe/Paris'})}`,
      ]
        .filter((line) => line !== null)
        .join('\n'),
    }),
  ]);

  if (!notified) {
    console.error(
      `${source} sign-up not saved: the e-mail to the owner failed`,
    );
    return Response.json({ok: false, error: 'storage'}, {status: 502});
  }
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return Response.json(
    {ok: true, code: NEWSLETTER_PROMO_CODE},
    {
      headers: {
        'Set-Cookie': `${PROMO_SIGNUP_COOKIE}=1; Path=/; Max-Age=${SIGNUP_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`,
      },
    },
  );
}

/**
 * Forwards a sign-up to the store's native customer form. Shopify redirects
 * (302) on success; only that or a 2xx counts as accepted.
 */
async function forwardToShopify({
  context,
  tags,
  field,
  value,
}: {
  context: Route.ActionArgs['context'];
  tags: string;
  field: 'phone' | 'email';
  value: string;
}) {
  const body = new URLSearchParams({
    form_type: 'customer',
    utf8: '✓',
    'contact[tags]': tags,
    [`contact[${field}]`]: value,
  });
  try {
    const res = await fetch(
      `https://${context.env.PUBLIC_STORE_DOMAIN}/contact`,
      {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: body.toString(),
        redirect: 'manual',
      },
    );
    // A 2xx, or the 302 a saved form gets. Shopify's 403 for a form sent
    // from a server used to count as accepted.
    return res.ok || (res.status >= 300 && res.status < 400);
  } catch (error) {
    console.error('Newsletter forward failed', error);
    return false;
  }
}

// Visiting /newsletter directly is not meaningful — send them home.
export async function loader() {
  return Response.redirect('/', 302);
}
