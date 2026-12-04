import {useRef, useState} from 'react';
import {useLocation} from 'react-router';
import {normalizePhone} from '~/lib/phone';
import {useT} from '~/lib/i18n';
import {writeToClipboard} from '~/components/NewsletterPopup';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status =
  'idle' | 'loading' | 'done' | 'invalidEmail' | 'invalidPhone' | 'error';

/**
 * Early-access sign-up (footer) — and the way to get the −10 % its text
 * promises. At the owner's request it asks for both the e-mail and the phone
 * number; /newsletter e-mails them to the owner, and only once that has gone
 * out does it answer with the code (REDA10), shown here at once, to copy or
 * apply to the cart.
 */
export function Newsletter() {
  const [status, setStatus] = useState<Status>('idle');
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLParagraphElement>(null);
  const {pathname} = useLocation();
  const t = useT();

  async function submit(form: HTMLFormElement) {
    const field = (name: string) =>
      (
        form.elements.namedItem(name) as HTMLInputElement | null
      )?.value.trim() ?? '';
    const email = field('email');
    const rawPhone = field('phone');
    const firstName = field('firstName');

    if (!EMAIL_RE.test(email)) {
      setStatus('invalidEmail');
      return;
    }
    // Checked here before the request, and again on the server.
    if (!normalizePhone(rawPhone)) {
      setStatus('invalidPhone');
      return;
    }

    setStatus('loading');
    try {
      const body = new URLSearchParams({
        'contact[email]': email,
        'contact[phone]': rawPhone,
        firstName,
        // Tells the server which sign-up point this is.
        source: 'footer',
      });
      const res = await fetch('/newsletter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: body.toString(),
      });
      const result = (await res.json().catch(() => null)) as {
        ok?: boolean;
        code?: string;
        error?: string;
      } | null;
      if (res.ok && result?.ok && result.code) {
        setCode(result.code);
        setStatus('done');
      } else if (result?.error === 'phone') {
        setStatus('invalidPhone');
      } else if (result?.error === 'email') {
        setStatus('invalidEmail');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(event.currentTarget);
  }

  async function copyCode() {
    if (await writeToClipboard(code)) {
      setCopied(true);
      return;
    }
    // Last resort: select the code, so a long-press or Ctrl+C copies it.
    const node = codeRef.current;
    const selection = window.getSelection();
    if (node && selection) {
      const range = document.createRange();
      range.selectNodeContents(node);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }

  return (
    <div className="newsletter">
      <p>{t('news.pitch1')}</p>
      <p>{t('news.pitch2')}</p>

      {status === 'done' ? (
        <div className="newsletter__code" role="status">
          <p className="newsletter__success">{t('news.thanks')}</p>
          <p className="newsletter__code-label">{t('news.codeLabel')}</p>
          <p className="newsletter__code-value" ref={codeRef}>
            {code}
          </p>
          <div className="newsletter__code-actions">
            <button
              type="button"
              className="btn"
              onClick={() => void copyCode()}
            >
              {copied ? t('popup.copied') : t('popup.copy')}
            </button>
            <a
              className="btn btn--ghost"
              href={`/discount/${encodeURIComponent(code)}?redirect=${encodeURIComponent(pathname)}`}
            >
              {t('popup.apply')}
            </a>
          </div>
        </div>
      ) : (
        <form className="newsletter__form" onSubmit={onSubmit} noValidate>
          <input
            type="text"
            name="firstName"
            placeholder={t('news.firstName')}
            autoComplete="given-name"
            aria-label={t('news.firstNameLabel')}
          />
          <input
            type="email"
            name="email"
            placeholder={t('news.placeholder')}
            required
            autoComplete="email"
            aria-label={t('news.emailLabel')}
          />
          <input
            type="tel"
            name="phone"
            placeholder={t('news.phonePlaceholder')}
            required
            autoComplete="tel"
            inputMode="tel"
            aria-label={t('news.phoneLabel')}
          />
          <button type="submit" className="btn" disabled={status === 'loading'}>
            {status === 'loading' ? '…' : t('news.subscribe')}
          </button>
          {(status === 'invalidEmail' ||
            status === 'invalidPhone' ||
            status === 'error') && (
            <p className="form-error" role="alert" style={{width: '100%'}}>
              {status === 'invalidEmail'
                ? t('news.errorEmail')
                : status === 'invalidPhone'
                  ? t('popup.invalidPhone')
                  : t('news.error')}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
