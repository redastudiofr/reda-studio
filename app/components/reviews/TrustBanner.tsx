import type {ReactNode} from 'react';
import {TRUSTPILOT} from '~/config/trustpilot';
import {LEGAL} from '~/config/legal';
import {useI18n} from '~/lib/i18n';

/**
 * Product page banner above the customer reviews: the shop's Trustpilot
 * score (app/config/trustpilot.ts), then delivery, returns and payment.
 * One pill-shaped row on computers; on phones the score sits on top and the
 * three reassurances on a second row, each on two lines.
 */
/**
 * With `rating` and `reviewCount` (Reda Studio's own customer reviews shown
 * on the page), the score is theirs and the Trustpilot mark is left out; the
 * Trustpilot figures (app/config/trustpilot.ts) are used only when Reda
 * Studio has a Trustpilot page of its own.
 */
export function TrustBanner(props: {rating?: number; reviewCount?: number}) {
  const {t, locale} = useI18n();
  const own = props.rating !== undefined && props.reviewCount !== undefined;
  const source = own
    ? {rating: props.rating!, reviewCount: props.reviewCount!, url: ''}
    : TRUSTPILOT;
  // 1,234 in English, 1 234 in French (no-break space so it never splits).
  const count = String(source.reviewCount).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    locale === 'fr' ? '\u00a0' : ',',
  );
  const rating = source.rating.toFixed(1);

  const score = (
    <>
      <span
        className="tp-banner__stars"
        role="img"
        aria-label={t(own ? 'trustBanner.starsLabelOwn' : 'trustBanner.starsLabel', {rating})}
      >
        {[0, 1, 2, 3, 4].map((index) => (
          <TileStar key={index} fill={starFill(source.rating, index)} />
        ))}
      </span>
      <span
        className="tp-banner__sep tp-banner__sep--mobile"
        aria-hidden="true"
      />
      <span className="tp-banner__score">
        <strong>{rating}/5</strong>{' '}
        <span>{t('trustBanner.count', {count})}</span>
      </span>
      {own ? null : (
        <>
          <span className="tp-banner__sep" aria-hidden="true" />
          <span className="tp-banner__brand">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d={STAR} fill="#00b67a" />
            </svg>
            Trustpilot
          </span>
        </>
      )}
    </>
  );

  const items: Array<{
    key: string;
    icon: ReactNode;
    title: string;
    detail: string;
  }> = [
    {
      key: 'delivery',
      icon: (
        <path d="M2 6.5h11.5v9.5H2zM13.5 9.5h4l3.5 3.5v3h-7.5M6 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
      ),
      title: t('trustBanner.deliveryTitle'),
      detail: t('trustBanner.deliveryDetail'),
    },
    {
      key: 'returns',
      icon: (
        <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4" />
      ),
      title: t('trustBanner.returnsTitle'),
      detail: t('trustBanner.returnsDetail', {days: LEGAL.returnDays}),
    },
    {
      key: 'payment',
      icon: <path d="M7 10.5V7.5a5 5 0 0 1 10 0v3M5.5 10.5h13v10h-13z" />,
      title: t('trustBanner.paymentTitle'),
      detail: t('trustBanner.paymentDetail'),
    },
  ];

  return (
    <div className="tp-banner">
      {source.url ? (
        <a
          className="tp-banner__rating"
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {score}
        </a>
      ) : (
        <div className="tp-banner__rating">{score}</div>
      )}
      <ul className="tp-banner__perks">
        {items.map((item) => (
          <li key={item.key}>
            <svg
              viewBox="0 0 24 24"
              width="26"
              height="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {item.icon}
            </svg>
            <span className="tp-banner__perk-text">
              <span>{item.title}</span> <span>{item.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const STAR =
  'M12 2.5l2.83 6.6 7.17.62-5.44 4.71 1.63 7.02L12 17.72l-6.19 3.73 1.63-7.02L2 9.72l7.17-.62z';

/** How much of star `index` (0–4) is filled for this rating, 0 to 1. */
function starFill(rating: number, index: number) {
  return Math.max(0, Math.min(1, rating - index));
}

/** A green tile with a white star; partially filled tiles show grey. */
function TileStar({fill}: {fill: number}) {
  return (
    <svg viewBox="0 0 24 24" className="tp-banner__tile" aria-hidden="true">
      <rect width="24" height="24" fill="#dcdce6" />
      <rect width={24 * fill} height="24" fill="#00b67a" />
      <path d={STAR} fill="#fff" transform="translate(2.4 2.4) scale(0.8)" />
    </svg>
  );
}
