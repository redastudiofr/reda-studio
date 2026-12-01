import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router';
import {RailArrows} from '~/components/RailArrows';
import {INSTAGRAM_URL, TIKTOK_URL} from '~/lib/social';
import {MAIN_PRODUCT_PATH} from '~/lib/visibleProducts';
import {useT} from '~/lib/i18n';
import {useHorizontalRail} from '~/lib/useHorizontalRail';
import type {SiteVideo} from '~/lib/productVideos';
import {useInAppBrowser} from '~/lib/inAppBrowser';

/*
 * « Rejoins la communauté » — nouvelle version du site.
 *
 * Repris du bloc de Hustle Studio (redastudiofr/hustle-studio,
 * app/components/CommunitySections.tsx), à la demande du propriétaire, et
 * adapté à reda studio : le logo reda studio, ses comptes, l'histoire de la
 * marque, et les photos et vidéos du Royal Longsleeve — White (public/v2/).
 * Styles : la section « Rejoins la communauté » en fin de app/styles/app.css.
 */

const ROYAL = 'Royal Longsleeve — White';

const BADDIES = {
  product: 'I Only Want Baddies Longsleeve — White',
  href: '/products/i-only-want-baddies-longsleeve-white',
};
const SCARED = {
  product: "I'm Scared Of Girls Tshirt — White",
  href: '/products/im-scared-of-girls-tshirt-white',
};
const MAKIN = {
  product: 'Tshirt Makin it happen — White',
  href: '/products/tshirt-makin-it-happen-white',
};
const ROYAL_LOOK = {product: ROYAL, href: MAIN_PRODUCT_PATH};

/**
 * The looks in the "become part of the community" carousel: the brand's own
 * photos (560px wide, 3:4), each with the product it shows and a link to it.
 * Different shots — never two crops of the same photo, and neither of the
 * banner's photos, which the visitor has just seen above. The three photos
 * of the t-shirts and the Baddies longsleeve (1 December 2026) alternate
 * with the Royal's.
 */
const LOOKS = [
  {src: '/v2/look-09-hall.webp', ...ROYAL_LOOK},
  {src: '/v2/look-11-baddies-scared.webp', ...BADDIES},
  {src: '/v2/look-07.webp', ...ROYAL_LOOK},
  {src: '/v2/look-12-makin.webp', ...MAKIN},
  {src: '/v2/look-10-river.webp', ...ROYAL_LOOK},
  {src: '/v2/look-13-scared.webp', ...SCARED},
  {src: '/v2/look-08.webp', ...ROYAL_LOOK},
  {src: '/v2/look-06.webp', ...ROYAL_LOOK},
  {src: '/v2/look-05-street-right.webp', ...ROYAL_LOOK},
];

/**
 * The brand's videos in the "follow us" row, in display order: re-encoded
 * for the web (540px wide, no sound — they play muted, on their own — H.264
 * with fast start), each with a poster frame shown until it plays.
 */
const LOCAL_VIDEOS: SiteVideo[] = [1, 2, 3, 4, 5, 6].map((n) => ({
  src: `/v2/videos/royal-0${n}.mp4`,
  poster: `/v2/videos/royal-0${n}.webp`,
}));

/**
 * "become part of the community": the whole block fills with black from the
 * logo outwards; under the title, a carousel of looks (LookRail).
 *
 * Everything starts visible: without JavaScript, or with reduced motion,
 * nothing is hidden. Once JavaScript runs the block is armed (empty disc,
 * no photos) and plays only when it is really on screen — there is no timer,
 * which used to play it before the visitor had scrolled down to it.
 */
/**
 * `videos` : celles de la fiche Shopify du produit (app/lib/productVideos.ts),
 * montrées avant celles de public/v2/videos/.
 */
/**
 * `showVideos` : faux sur la page produit, où le propriétaire ne veut plus
 * de vidéos ; le bloc y garde les liens Instagram et TikTok.
 */
export function CommunityV2({
  videos = [],
  showVideos = true,
}: {
  videos?: SiteVideo[];
  showVideos?: boolean;
}) {
  const allVideos = [...videos, ...LOCAL_VIDEOS];
  const t = useT();
  return (
    // Nouvelle version : sur fond clair, sans le noir qui s'étendait depuis
    // le logo à l'arrivée (retiré à la demande du propriétaire). Voir
    // .st-community--light à la fin d'app.css.
    <section
      className="st-community st-community--light"
      aria-labelledby="st-community-title"
    >
      <span className="st-community__logo" aria-hidden="true">
        <span className="brand-wordmark" />
      </span>
      <h2 className="st-community__title" id="st-community-title">
        {t('v2.communityTitle')}
      </h2>
      <LookRail />
      <div className="st-community__about">
        <Link to="/about" prefetch="intent" className="st-community__story">
          {t('v2.storyButton')}
        </Link>
      </div>
      <FollowUs videos={showVideos ? allVideos : []} />
    </section>
  );
}

/**
 * "follow us", inside the black block: the two accounts — Instagram and
 * TikTok — as bold links that open the profile, then the brand's videos
 * (`videos`) in a row you can swipe, drag or move with the
 * arrows.
 */
function FollowUs({videos}: {videos: SiteVideo[]}) {
  const t = useT();
  const accounts = [
    {name: 'Instagram', href: INSTAGRAM_URL},
    {name: 'TikTok', href: TIKTOK_URL},
  ].filter((account) => account.href);

  return (
    <section className="st-tiktok" aria-labelledby="st-tiktok-title">
      <h2 className="st-tiktok__title" id="st-tiktok-title">
        {t('v2.followTitle')}
      </h2>
      {accounts.length > 0 && (
        <p className="st-tiktok__accounts">
          {accounts.map((account) => (
            <a
              key={account.name}
              href={account.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {account.name}
            </a>
          ))}
        </p>
      )}
      <p className="st-tiktok__text">{t('v2.tiktokText')}</p>
      {videos.length > 0 && <VideoRail videos={videos} />}
    </section>
  );
}

/**
 * The videos' row: endless both ways, swiped on touch, dragged or moved with
 * the arrows with a mouse.
 *
 * Every video plays on its own — muted, looping — once the row comes near
 * the screen: the ones in view or next to it play, those far along the row
 * wait until they come close (the list repeated five times would otherwise
 * all decode at once). A page never scrolled that far downloads none.
 */
/**
 * How many times the video list is repeated in the endless row. Five rather
 * than Hustle Studio's three: with two videos, three copies are barely wider
 * than a computer screen, and the row must always reach past both edges.
 */
const COPIES = 5;

function VideoRail({videos}: {videos: SiteVideo[]}) {
  const t = useT();
  /*
   * Dans le navigateur intégré de TikTok, d'Instagram ou de Facebook, une
   * vidéo qui démarre est envoyée au lecteur du téléphone, en plein écran,
   * quoi qu'en dise la page (voir app/lib/inAppBrowser.ts) : là, la rangée
   * montre la vignette de chaque vidéo, sans rien lire. Partout ailleurs,
   * les vidéos jouent dans la rangée.
   */
  const inApp = useInAppBrowser();
  // Drag and arrows from the shared hook; the endless wrap is done here, so
  // that it never fights a finger: see the effect below.
  const {ref, scrollByCard} = useHorizontalRail<HTMLDivElement>();

  /*
   * Endless both ways, smoothly. The list is rendered COPIES times and the
   * row starts in the middle copy. The position is moved back by whole
   * copies only once the row has come to rest (no scroll event for a
   * moment), never during a swipe — moving it mid-flight is what made the
   * phone's momentum scrolling stutter. With three copies there is always
   * plenty of room on both sides before it rests.
   */
  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    // One copy is every video plus as many gaps; the row has one gap fewer.
    const copyWidth = () => {
      const track = rail.firstElementChild as HTMLElement | null;
      const gap = track
        ? parseFloat(getComputedStyle(track).columnGap) || 0
        : 0;
      return (rail.scrollWidth + gap) / COPIES;
    };
    rail.scrollLeft = copyWidth() * Math.floor(COPIES / 2);

    let timer = 0;
    // Where the drift last put the row: a scroll event that finds it there
    // is the drift's own, not the visitor's.
    let driftedTo = -1;
    let heldUntil = 0;
    const hold = () => {
      heldUntil = performance.now() + 2500;
    };
    const recentre = () => {
      const width = copyWidth();
      if (!width) return;
      const middle = width * Math.floor(COPIES / 2);
      const offset = rail.scrollLeft - middle;
      const shift = Math.round(offset / width) * width;
      if (shift) rail.scrollLeft -= shift;
    };
    const onScroll = () => {
      if (Math.abs(rail.scrollLeft - driftedTo) < 2) return;
      // The visitor's own scroll (momentum included) holds the drift.
      hold();
      window.clearTimeout(timer);
      timer = window.setTimeout(recentre, 180);
    };
    rail.addEventListener('scroll', onScroll, {passive: true});

    /*
     * Always turning: the row drifts slowly to the left on its own, forever
     * (the copies are re-centred as it goes). A touch, a drag, the wheel or
     * an arrow pauses it; it picks up again a moment after the hand leaves.
     * Off screen, with reduced motion or in a hidden tab, it stays still.
     */
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const SPEED = 34; // px per second
    let frame = 0;
    let last = 0;
    let carry = 0;
    let onScreen = false;
    // Measured once and on resize, never inside the frame loop: reading
    // layout there would force the browser to lay the page out every frame.
    let width = copyWidth();
    const resized = new ResizeObserver(() => {
      width = copyWidth();
    });
    resized.observe(rail);
    const limit = () => width * (Math.floor(COPIES / 2) + 1);

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const elapsed = last ? Math.min(now - last, 64) : 0;
      last = now;
      if (reduce.matches || document.hidden) return;
      if (now < heldUntil) {
        carry = 0;
        return;
      }
      carry += (SPEED * elapsed) / 1000;
      const whole = Math.floor(carry);
      if (!whole) return;
      carry -= whole;
      let next = rail.scrollLeft + whole;
      if (width && next > limit()) next -= width;
      rail.scrollLeft = next;
      driftedTo = next;
    };

    // The loop only runs while the row is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen && !frame) {
        last = 0;
        frame = requestAnimationFrame(step);
      } else if (!onScreen && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    seen.observe(rail);

    const events = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const;
    events.forEach((name) =>
      rail.addEventListener(name, hold, {passive: true}),
    );
    const wrap = rail.parentElement;
    wrap?.addEventListener('click', hold);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
      rail.removeEventListener('scroll', onScroll);
      events.forEach((name) => rail.removeEventListener(name, hold));
      wrap?.removeEventListener('click', hold);
    };
  }, [ref]);

  useEffect(() => {
    const rail = ref.current;
    if (!rail || typeof IntersectionObserver === 'undefined') return;
    const videos = [...rail.querySelectorAll('video')];

    /*
     * A video plays only when the row is really on the screen AND the video
     * is in view along the row; everything else is paused. Nothing is
     * fetched before the row comes near: no `autoplay` attribute (which
     * made the browser download and start every video as the page opened,
     * wherever the row was), and the posters are only set when the row gets
     * close.
     */
    const inRow = new Set<HTMLVideoElement>();
    let onScreen = false;
    const sync = () => {
      for (const video of videos) {
        if (onScreen && inRow.has(video)) {
          if (!video.paused) continue;
          video.muted = true;
          video.preload = 'auto';
          video.play().catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
      }
    };

    const along = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) inRow.add(video);
          else inRow.delete(video);
        }
        sync();
      },
      {root: rail, rootMargin: '0px 60px'},
    );
    videos.forEach((video) => along.observe(video));

    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    seen.observe(rail);

    // Posters, once the row is near.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        videos.forEach((video) => {
          if (video.dataset.poster) video.poster = video.dataset.poster;
        });
        near.disconnect();
      },
      {rootMargin: '800px 0px'},
    );
    near.observe(rail);

    /*
     * Safari can refuse to start even muted videos on its own (Low Power
     * Mode, its auto-play setting). The visitor's next touch, click or key
     * lets them play: try again then — still only for the videos on screen.
     */
    // Only a deliberate click (no drag) retries: never the touch that ends a
    // swipe, which is when the videos used to jump on screen.
    const onClick = () => sync();
    document.addEventListener('click', onClick, {passive: true});

    return () => {
      near.disconnect();
      seen.disconnect();
      along.disconnect();
      document.removeEventListener('click', onClick);
    };
  }, [ref]);

  const copies = Array.from({length: COPIES}, (_, copy) => copy);

  return (
    <div className="st-tiktok__rail-wrap">
      <div className="st-tiktok__rail" ref={ref}>
        <div className="st-tiktok__videos">
          {copies.map((copy) =>
            videos.map((video) =>
              inApp ? (
                <img
                  key={`${copy}-${video.src}`}
                  className="st-tiktok__video"
                  src={video.poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  aria-hidden="true"
                  draggable={false}
                />
              ) : (
                <video
                  key={`${copy}-${video.src}`}
                  className="st-tiktok__video"
                  src={video.src}
                  data-poster={video.poster}
                  muted
                  loop
                  playsInline
                  // Les anciennes écritures de playsinline, pour les navigateurs
                  // intégrés qui ne lisent pas l'autre : sans elles, la vidéo
                  // part en plein écran en démarrant.
                  // eslint-disable-next-line react/no-unknown-property
                  webkit-playsinline="true"
                  // eslint-disable-next-line react/no-unknown-property
                  x5-playsinline="true"
                  controls={false}
                  controlsList="nodownload nofullscreen noremoteplayback"
                  disablePictureInPicture
                  disableRemotePlayback
                  {...{'x-webkit-airplay': 'deny'}}
                  preload="none"
                  aria-hidden="true"
                  tabIndex={-1}
                  draggable={false}
                />
              ),
            ),
          )}
        </div>
      </div>
      <RailArrows
        onPrev={() => scrollByCard(-1)}
        onNext={() => scrollByCard(1)}
        prevLabel={t('rail.prevVideo')}
        nextLabel={t('rail.nextVideo')}
      />
    </div>
  );
}

/**
 * How many times the looks are repeated in the endless row: with nine
 * photos, one copy is several screens wide on a phone, and two copies on
 * each side of the middle leave room for any swipe before it comes to rest.
 */
const LOOK_COPIES = 5;

/**
 * The looks carousel, on the same mechanics as the old reda studio
 * community row (CommunitySlider): the browser's own scrolling, with its
 * momentum, and a light snap (proximity) that settles near a photo without
 * pulling the row back at every step. Endless both ways: useHorizontalRail
 * moves the row back by whole copies once it is at rest. Nothing is computed
 * while it moves, so the swipe is never held back.
 */
function LookRail() {
  const t = useT();
  const {ref, scrollByCard} = useHorizontalRail<HTMLDivElement>({
    loop: true,
    copies: LOOK_COPIES,
  });
  const cards = Array.from({length: LOOK_COPIES}, () => LOOKS).flat();

  return (
    <div className="hs-look">
      <div className="hs-look__rail" ref={ref}>
        {cards.map((look, index) => (
          <Link
            // The same looks repeated: the position is the only stable key.
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            to={look.href}
            prefetch="intent"
            className="hs-look__card"
            draggable={false}
            // Only the middle copy is read out and reachable with Tab.
            {...(Math.floor(index / LOOKS.length) !==
            Math.floor(LOOK_COPIES / 2)
              ? {'aria-hidden': true, tabIndex: -1}
              : {})}
          >
            <img
              src={look.src}
              alt={look.product}
              width={560}
              height={747}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </Link>
        ))}
      </div>
      <button
        type="button"
        className="hs-look__arrow hs-look__arrow--prev"
        onClick={() => scrollByCard(-1)}
        aria-label={t('rail.prevProduct')}
      >
        <svg viewBox="0 0 18 18" aria-hidden="true">
          <path d="M16 9H3M8 4L3 9l5 5" />
        </svg>
      </button>
      <button
        type="button"
        className="hs-look__arrow hs-look__arrow--next"
        onClick={() => scrollByCard(1)}
        aria-label={t('rail.nextProduct')}
      >
        <svg viewBox="0 0 18 18" aria-hidden="true">
          <path d="M2 9h13M10 4l5 5-5 5" />
        </svg>
      </button>
    </div>
  );
}
