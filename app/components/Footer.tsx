import {useId, useState} from 'react';
import {Link, NavLink} from 'react-router';
import {Newsletter} from '~/components/Newsletter';
import {LanguageSwitcher} from '~/components/LanguageSwitcher';
import {BRAND} from '~/config/brand';
import type {NavLinkConfig} from '~/config/navigation';
import {useT} from '~/lib/i18n';
import {HAS_LANGUAGE_CHOICE} from '~/lib/i18n/locale';
import {PaymentIcons} from '~/components/store/PaymentIcons';

const LEGAL_LINKS: NavLinkConfig[] = [
  {labelKey: 'footer.privacy', to: '/legal/privacy'},
  {labelKey: 'footer.termsOfSale', to: '/legal/terms'},
  {labelKey: 'footer.legalNotice', to: '/legal/legal-notice'},
];

const SERVICE_LINKS: NavLinkConfig[] = [
  {labelKey: 'footer.contact', to: '/contact'},
  {labelKey: 'footer.shippingReturn', to: '/legal/returns'},
  {labelKey: 'footer.trackOrder', to: '/order-tracking'},
];

/**
 * Site footer: "become part of the community" (logo, title, the brand's
 * photos, a link to the story), the brand's TikTok, then the newsletter, then
 * socials (only the profiles set in app/config/brand.ts), legal pages and
 * order help; country, language and the logo at the bottom.
 */
export function Footer() {
  const t = useT();
  const year = new Date().getFullYear();
  const socials = [
    {label: 'Instagram', href: BRAND.social.instagram},
    {label: 'TikTok', href: BRAND.social.tiktok},
  ].filter((social) => social.href);

  return (
    <footer className="sx-footer st-footer">
      <div className="sx-footer__top">
        <div className="sx-footer__news">
          <h3 className="sx-footer__news-title">{t('footer.joinTitle')}</h3>
          <Newsletter compact />
        </div>

        {socials.length > 0 && (
          <FooterFold title={t('footer.socials')}>
            {socials.map((social) => (
              <li key={social.label}>
                <a href={social.href} target="_blank" rel="noopener noreferrer">
                  {social.label}
                </a>
              </li>
            ))}
          </FooterFold>
        )}

        <FooterColumn title={t('footer.legal')} links={LEGAL_LINKS} />
        <FooterColumn title={t('footer.support')} links={SERVICE_LINKS} />
      </div>

      <div className="sx-footer__bottom">
        <div className="sx-footer__prefs">
          <p>
            {t('footer.country')}: <span>France</span>
          </p>
          {HAS_LANGUAGE_CHOICE && (
            <div className="sx-footer__lang">
              {t('footer.language')}: <LanguageSwitcher />
            </div>
          )}
          <p className="sx-footer__copy">
            © {year}, {BRAND.name}
          </p>
          <PaymentIcons className="st-footer__pay" />
        </div>
        <Link to="/" className="sx-footer__logo" aria-label={BRAND.name}>
          <span className="brand-wordmark" aria-hidden="true" />
        </Link>
      </div>
    </footer>
  );
}

function FooterColumn({title, links}: {title: string; links: NavLinkConfig[]}) {
  const t = useT();
  return (
    <FooterFold title={title}>
      {links.map((link) => (
        <li key={link.to}>
          <NavLink to={link.to} prefetch="intent">
            {t(link.labelKey)}
          </NavLink>
        </li>
      ))}
    </FooterFold>
  );
}

/**
 * A footer group: on a phone, a row with "+" that opens its links; on a
 * computer, always open (on.css hides the toggle there).
 */
function FooterFold({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <nav
      className={`sx-footer__col sx-footer__fold${open ? ' is-open' : ''}`}
      aria-label={title}
    >
      <h3>
        <button
          type="button"
          className="sx-footer__fold-btn"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
        >
          <span>{title}</span>
          <span className="sx-footer__fold-icon" aria-hidden="true" />
        </button>
      </h3>
      <ul id={id}>{children}</ul>
    </nav>
  );
}
