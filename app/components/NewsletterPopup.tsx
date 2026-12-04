import {useCallback, useEffect, useRef, useState} from 'react';
import {useLocation} from 'react-router';
import {CloseIcon} from '~/components/Icons';
import {lockScroll, unlockScroll} from '~/lib/scrollLock';
import {countDigits, normalizePhone} from '~/lib/phone';
import {PROMO_SIGNUP_COOKIE} from '~/lib/newsletterPromo';
import {useT} from '~/lib/i18n';

/** Signed up: never shown again. The server sets the cookie; this is the second copy. */
const SIGNUP_STORAGE_KEY = 'reda-studio-promo-signup';
/** Written by the pop-up before -15%, only once someone had actually subscribed. */
const LEGACY_SIGNUP_STORAGE_KEY = 'reda-studio-newsletter-subscribed';

/** Closed with the X: left alone for DISMISS_DAYS — a year, so in practice
    shown once, as the owner asked of the welcome pop-up. */
const DISMISS_COOKIE = 'reda_promo_dismissed';
const DISMISS_STORAGE_KEY = 'reda-studio-promo-dismissed';
const DISMISS_DAYS = 365;

const DAY_SECONDS = 60 * 60 * 24;
const SIGNUP_MAX_AGE_SECONDS = DAY_SECONDS * 365;
const OPEN_DELAY_MS = 3000;

/*
 * Every fact is recorded twice, in a cookie and in localStorage, because
 * browsers evict the two under different rules — Safari caps script-written
 * storage at seven days of inactivity. Either one is enough.
 *
 * Both throw outright when a browser blocks storage (Safari private mode being
 * the classic case), so every access fails soft: an unguarded read would take
 * the whole page down over a marketing pop-up.
 */
export function hasCookie(name: string): boolean {
  try {
    return document.cookie
      .split(';')
      .some((entry) => entry.trim().startsWith(`${name}=`));
  } catch {
    return false;
  }
}

export function setCookie(name: string, maxAgeSeconds: number) {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=1; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secure}`;
  } catch {
    // Nothing to do — localStorage is the other half.
  }
}

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Nothing to do — the cookie is the other half.
  }
}

function hasSignedUp(): boolean {
  return (
    hasCookie(PROMO_SIGNUP_COOKIE) ||
    readStorage(SIGNUP_STORAGE_KEY) !== null ||
    readStorage(LEGACY_SIGNUP_STORAGE_KEY) !== null
  );
}

function recentlyDismissed(): boolean {
  if (hasCookie(DISMISS_COOKIE)) return true;
  const dismissedAt = Number(readStorage(DISMISS_STORAGE_KEY));
  return (
    dismissedAt > 0 &&
    Date.now() - dismissedAt < DISMISS_DAYS * DAY_SECONDS * 1000
  );
}

function rememberSignup() {
  writeStorage(SIGNUP_STORAGE_KEY, String(Date.now()));
  setCookie(PROMO_SIGNUP_COOKIE, SIGNUP_MAX_AGE_SECONDS);
}

function rememberDismissal() {
  writeStorage(DISMISS_STORAGE_KEY, String(Date.now()));
  setCookie(DISMISS_COOKIE, DISMISS_DAYS * DAY_SECONDS);
}

/**
 * The async Clipboard API needs a secure context and, on older Safari and
 * Opera, isn't there at all — hence the execCommand fallback, which works from
 * a click on every browser this shop sees.
 */
export async function writeToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission refused — try the fallback.
  }

  try {
    const field = document.createElement('textarea');
    field.value = text;
    // readonly keeps the iOS keyboard from opening; off-screen keeps it invisible.
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '0';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    field.remove();
    return copied;
  } catch {
    return false;
  }
}

type Status =
  'idle' | 'loading' | 'done' | 'error' | 'invalid' | 'invalidEmail';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Welcome pop-up: -15% in exchange for a phone number.
 *
 * - Shown only to a visitor who hasn't signed up. Once they have, never again.
 * - Closing it (X, the backdrop, Escape) is remembered for DISMISS_DAYS, so it
 *   doesn't come back on every page or every visit — only after that pause.
 * - Hidden entirely while `enabled` is false, i.e. while the server has no
 *   Notion database to store numbers in: better no offer than a code handed
 *   out for a sign-up that was never saved.
 *
 * The code shown is the one the server returns, and only after it has
 * confirmed the number is stored — see app/routes/newsletter.tsx.
 */
export function NewsletterPopup({enabled}: {enabled: boolean}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [code, setCode] = useState('');
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  );
  const [digitCount, setDigitCount] = useState(0);
  // A short technical reference shown with a failed save (e.g. N404), so a
  // screenshot is enough to tell what went wrong — see NotionError.
  const [errorRef, setErrorRef] = useState('');
  const statusRef = useRef<Status>('idle');
  const codeRef = useRef<HTMLParagraphElement>(null);
  const {pathname} = useLocation();
  const t = useT();

  statusRef.current = status;

  useEffect(() => {
    if (!enabled || hasSignedUp() || recentlyDismissed()) return;
    const timer = setTimeout(() => setOpen(true), OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled]);

  const close = useCallback(() => {
    // Closing after signing up isn't a dismissal — that visitor is already
    // recorded as signed up and won't see it again anyway.
    if (statusRef.current !== 'done') rememberDismissal();
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') close();
      },
      {signal: controller.signal},
    );

    // Shared with the cart, search and menu drawers — see app/lib/scrollLock.ts
    // for why locking the page must not be allowed to resize it.
    lockScroll();

    return () => {
      controller.abort();
      unlockScroll();
    };
  }, [open, close]);

  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = setTimeout(() => setCopyState('idle'), 2500);
    return () => clearTimeout(timer);
  }, [copyState]);

  async function submit(form: HTMLFormElement) {
    if (statusRef.current === 'loading') return;
    const raw =
      (form.elements.namedItem('phone') as HTMLInputElement | null)?.value ??
      '';
    const email = (
      (form.elements.namedItem('email') as HTMLInputElement | null)?.value ?? ''
    ).trim();

    // E-mail and phone, both required (owner's request, 4 December 2026).
    if (!EMAIL_RE.test(email)) {
      setStatus('invalidEmail');
      return;
    }

    // Checked before the request so a mistyped number never reaches the
    // network — and again on the server, since this check can be bypassed.
    const phone = normalizePhone(raw);
    setDigitCount(countDigits(raw));
    if (!phone) {
      setStatus('invalid');
      return;
    }

    setStatus('loading');
    try {
      const res = await fetch('/newsletter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          'contact[email]': email,
          'contact[phone]': phone,
          source: 'popup',
        }).toString(),
      });
      const result = (await res.json().catch(() => null)) as {
        ok?: boolean;
        code?: string;
        alreadyRegistered?: boolean;
        error?: string;
        ref?: string;
      } | null;

      if (res.ok && result?.ok && result.code) {
        rememberSignup();
        setCode(result.code);
        setAlreadyRegistered(Boolean(result.alreadyRegistered));
        setStatus('done');
      } else {
        setErrorRef(result?.ref ?? `H${res.status}`);
        setStatus(
          result?.error === 'phone'
            ? 'invalid'
            : result?.error === 'email'
              ? 'invalidEmail'
              : 'error',
        );
      }
    } catch {
      setErrorRef('NET');
      setStatus('error');
    }
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(event.currentTarget);
  }

  async function copyCode() {
    if (await writeToClipboard(code)) {
      setCopyState('copied');
      return;
    }
    // Last resort: select the code on screen, so a long-press or Ctrl+C copies it.
    const node = codeRef.current;
    const selection = window.getSelection();
    if (node && selection) {
      const range = document.createRange();
      range.selectNodeContents(node);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    setCopyState('failed');
  }

  if (!open) return null;

  /*
   * Repris d'atelier-belcourt.com : le fond s'assombrit, la carte s'ouvre sur
   * le formulaire seul puis s'élargit pour découvrir la photo à gauche, et les
   * lignes montent l'une après l'autre. Sur téléphone, la photo est un bandeau
   * en haut de la carte, qui se découvre de haut en bas. Tout est en CSS
   * (.phone-popup dans app.css) : les animations finissent toujours sur le
   * contenu visible, même si le JavaScript s'arrête là.
   */
  return (
    <div
      className="phone-popup"
      role="dialog"
      aria-modal
      aria-label={t('popup.title')}
    >
      <button
        type="button"
        className="phone-popup__backdrop"
        onClick={close}
        aria-label={t('nav.close')}
      />
      <div className="phone-popup__card">
        <div className="phone-popup__media">
          <img
            src="/v2/popup-flint.webp"
            alt=""
            width="900"
            height="1399"
            decoding="async"
          />
        </div>
        <button
          type="button"
          className="phone-popup__close"
          onClick={close}
          aria-label={t('nav.close')}
        >
          <CloseIcon />
        </button>

        <div className="phone-popup__content">
          {status === 'done' ? (
            <div className="phone-popup__inner">
              <p className="phone-popup__eyebrow">
                {alreadyRegistered
                  ? t('popup.alreadyRegistered')
                  : t('popup.codeLabel')}
              </p>
              <p className="phone-popup__code" ref={codeRef}>
                {code}
              </p>
              <button
                type="button"
                className="phone-popup__primary"
                onClick={() => void copyCode()}
              >
                {copyState === 'copied' ? t('popup.copied') : t('popup.copy')}
              </button>
              <a
                className="phone-popup__secondary"
                href={`/discount/${encodeURIComponent(code)}?redirect=${encodeURIComponent(pathname)}`}
              >
                {t('popup.apply')}
              </a>
              <p className="phone-popup__note" role="status" aria-live="polite">
                {copyState === 'failed'
                  ? t('popup.copyFailed')
                  : t('popup.codeHint')}
              </p>
            </div>
          ) : (
            <form className="phone-popup__inner" onSubmit={onSubmit} noValidate>
              <p className="phone-popup__eyebrow">{t('popup.eyebrow')}</p>
              <h2 className="phone-popup__title">{t('popup.title')}</h2>
              <p className="phone-popup__text">{t('popup.text')}</p>
              <input
                className="phone-popup__input"
                type="email"
                name="email"
                placeholder={t('popup.emailPlaceholder')}
                aria-label={t('popup.emailLabel')}
                autoComplete="email"
                required
                onChange={() =>
                  status !== 'loading' && status !== 'idle' && setStatus('idle')
                }
              />
              <input
                className="phone-popup__input"
                type="tel"
                name="phone"
                placeholder={t('popup.phonePlaceholder')}
                aria-label={t('popup.phoneLabel')}
                autoComplete="tel"
                inputMode="tel"
                required
                onChange={() =>
                  status !== 'loading' && status !== 'idle' && setStatus('idle')
                }
              />
              <button
                type="submit"
                className="phone-popup__primary"
                disabled={status === 'loading'}
              >
                {status === 'loading' ? '…' : t('popup.cta')}
              </button>
              {status === 'invalid' ||
              status === 'invalidEmail' ||
              status === 'error' ? (
                <p
                  className="phone-popup__note phone-popup__note--error"
                  role="alert"
                >
                  {status === 'invalid'
                    ? t('popup.invalidPhone')
                    : status === 'invalidEmail'
                      ? t('news.errorEmail')
                      : t('popup.error')}
                  {/* Said back so a slip — two extra digits, a missing one —
                      is obvious instead of leaving the visitor guessing. */}
                  {status === 'invalid' &&
                    digitCount > 0 &&
                    ` (${t('popup.digitsTyped', {count: digitCount})})`}
                  {status === 'error' && errorRef && ` (${errorRef})`}
                </p>
              ) : (
                <p className="phone-popup__note">{t('popup.fineprint')}</p>
              )}
              <button
                type="button"
                className="phone-popup__secondary"
                onClick={close}
              >
                {t('popup.noThanks')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
