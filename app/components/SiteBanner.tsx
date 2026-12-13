import {PROMOTIONS, isLive} from '~/config/promotions';
import {useT} from '~/lib/i18n';

/**
 * The thin band above the header: the first-order discount, with its code.
 * Nothing is shown unless the code is live (app/config/promotions.ts).
 */
export function SiteBanner() {
  const t = useT();
  const offer = PROMOTIONS.topBanner;
  if (!isLive(offer)) return null;
  return (
    <div className="site-banner" role="region" aria-label={t('banner.label')}>
      <p>
        {t('banner.firstOrder', {percent: offer.percent, code: offer.code})}
      </p>
    </div>
  );
}
