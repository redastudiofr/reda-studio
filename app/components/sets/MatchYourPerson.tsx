import {useEffect, useRef} from 'react';
import {Link} from 'react-router';
import {MATCH_PHOTOS, SETS_BUNDLE} from '~/config/sets';
import {isLive} from '~/config/promotions';
import {useT} from '~/lib/i18n';
import {useInAppBrowser} from '~/lib/inAppBrowser';

/**
 * "Match your person": two photos of the sets worn side by side, and a panel
 * that sends to the sets. The two-set price is only stated once the Shopify
 * code behind it exists (SETS_BUNDLE); no shipping promise is made here.
 */
export function MatchYourPerson() {
  const t = useT();
  const bundleLive = isLive(SETS_BUNDLE);
  return (
    <section className="hs-match" aria-labelledby="hs-match-title">
      <div className="hs-match__photos">
        {MATCH_PHOTOS.map((photo) => (
          <Link
            key={photo.src}
            to={photo.href}
            prefetch="intent"
            className="hs-match__photo"
          >
            {photo.video ? (
              <MatchVideo
                src={photo.video}
                poster={photo.src}
                label={photo.alt}
                width={photo.width}
                height={photo.height}
              />
            ) : (
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
              />
            )}
            <span className="hs-match__label">{photo.label}</span>
          </Link>
        ))}
      </div>
      <div className="hs-match__panel">
        <p className="hs-match__eyebrow">{t('match.eyebrow')}</p>
        <h2 className="hs-match__title" id="hs-match-title">
          {t('match.title')}
        </h2>
        <p className="hs-match__text">
          {bundleLive
            ? t('match.textDeal', {
                count: SETS_BUNDLE.sets,
                amount: `€${SETS_BUNDLE.amount}`,
              })
            : t('match.text')}
        </p>
        <div className="hs-match__actions">
          <Link to="/sets" prefetch="intent" className="hs-match__btn">
            {t('match.shop')}
          </Link>
          <a href="#the-sets" className="hs-match__btn hs-match__btn--ghost">
            {t('match.colours')}
          </a>
        </div>
      </div>
    </section>
  );
}

/**
 * A video that plays all the time, on a loop and without sound. React does
 * not write `muted` into the server HTML, and browsers only autoplay muted
 * videos, so it is set again and playback started once the page is live.
 */
function MatchVideo({
  src,
  poster,
  label,
  width,
  height,
}: {
  src: string;
  poster: string;
  label: string;
  width: number;
  height: number;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  // Inside an app's built-in browser (TikTok, Instagram…) a playing video is
  // forced full screen: the still image is shown there instead. Detected on
  // the server (root loader), so the right markup arrives first time.
  const inApp = useInAppBrowser();

  useEffect(() => {
    const video = ref.current;
    if (inApp || !video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    // Once a browser has put it full screen anyway, it is left alone: forcing
    // it to play again would only reopen the full-screen player.
    let givenUp = false;
    const play = () => {
      if (givenUp || !video.paused) return;
      video.play().catch(() => {
        // Refused for now (Low Power Mode, data saver…): tried again at the
        // next touch, scroll or return to the tab.
      });
    };
    const giveUp = () => {
      givenUp = true;
      video.pause();
    };
    video.addEventListener('webkitbeginfullscreen', giveUp);
    const onFullscreen = () => {
      if (document.fullscreenElement === video) {
        void document.exitFullscreen().catch(() => {});
        giveUp();
      }
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    play();
    const events = ['touchend', 'click', 'pointerup', 'keydown', 'scroll'];
    events.forEach((name) =>
      window.addEventListener(name, play, {passive: true}),
    );
    const onVisible = () => {
      if (document.visibilityState === 'visible') play();
    };
    document.addEventListener('visibilitychange', onVisible);
    video.addEventListener('pause', play);
    video.addEventListener('canplay', play);
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) play();
          });
    observer?.observe(video);
    return () => {
      events.forEach((name) => window.removeEventListener(name, play));
      document.removeEventListener('visibilitychange', onVisible);
      video.removeEventListener('pause', play);
      video.removeEventListener('canplay', play);
      video.removeEventListener('webkitbeginfullscreen', giveUp);
      document.removeEventListener('fullscreenchange', onFullscreen);
      observer?.disconnect();
    };
  }, [inApp]);

  if (inApp) {
    return (
      <img
        src={poster}
        alt={label}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
      />
    );
  }

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      width={width}
      height={height}
      autoPlay
      muted
      loop
      playsInline
      // Legacy spellings, for embedded browsers that read those only.
      // eslint-disable-next-line react/no-unknown-property
      webkit-playsinline="true"
      // eslint-disable-next-line react/no-unknown-property
      x5-playsinline="true"
      preload="auto"
      aria-label={label}
      disablePictureInPicture
      disableRemotePlayback
      controls={false}
      tabIndex={-1}
    />
  );
}
