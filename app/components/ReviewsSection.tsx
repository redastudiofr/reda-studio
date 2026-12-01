import {Link} from 'react-router';
import type {Review} from '~/data/reviews';
import {StarRating} from '~/components/StarRating';
import {RailArrows} from '~/components/RailArrows';
import {Reveal} from '~/components/Reveal';
import {useHorizontalRail} from '~/lib/useHorizontalRail';
import {useCenterFocus} from '~/lib/useCenterFocus';
import {useI18n, useT} from '~/lib/i18n';

/**
 * One review: the stars and the customer's name on the same line, then the
 * review in the words it was written in, then where and when it was left.
 * No avatar, no badge — what the customer said, and nothing invented around
 * it.
 */
function ReviewCard({review}: {review: Review}) {
  const {locale} = useI18n();
  const t = useT();
  const [open, close] = locale === 'fr' ? ['« ', ' »'] : ['“', '”'];
  const place = [review.city, review.country].filter(Boolean).join(', ');
  const meta = [place, review.date].filter(Boolean).join(' · ');

  return (
    <article className="review-card">
      <header className="review-card__head">
        {/* Un avis reçu sans étoiles s'affiche avec 5, à la demande du
            propriétaire. Affichage seul : `review.rating` reste vide, et ces
            avis n'entrent toujours dans aucune moyenne (getRatingForSeed). */}
        <StarRating rating={review.rating ?? 5} className="review-card__stars" />
        <span className="review-card__name">
          {review.name ?? t('reviews.anonymous')}
        </span>
      </header>

      <p className="review-card__text">
        {open}
        {review.text}
        {close}
      </p>

      {meta && <p className="review-card__meta">{meta}</p>}
    </article>
  );
}

/**
 * One row of reviews, each shown once, scrolled by hand (finger, trackpad,
 * the arrows).
 *
 * Reveal blurs the row on arrival and clears it — and can never leave it
 * blurred, since it shows its content with no transition at all when its
 * observer never reports. useCenterFocus then keeps whatever is passing the
 * middle sharp and lets the rest soften.
 */
function ReviewRow({reviews}: {reviews: Review[]}) {
  const t = useT();
  // Chaque avis une seule fois : plus de rangée répétée trois fois pour
  // tourner sans fin (ni de défilement automatique, qui en avait besoin).
  const {ref, scrollByCard} = useHorizontalRail<HTMLDivElement>();
  useCenterFocus(ref);

  if (!reviews.length) return null;

  const copies = [0];

  return (
    <Reveal as="div" className="rail-wrap">
      <div className="reviews-row" ref={ref}>
        {copies.map((copy) =>
          reviews.map((review) => (
            <div
              className="reviews-row__item"
              key={`${copy}-${review.id}`}
              aria-hidden={copy === 0 ? undefined : true}
            >
              <ReviewCard review={review} />
            </div>
          )),
        )}
      </div>
      <RailArrows
        onPrev={() => scrollByCard(-1)}
        onNext={() => scrollByCard(1)}
        prevLabel={t('reviews.prev')}
        nextLabel={t('reviews.next')}
      />
    </Reveal>
  );
}

/**
 * Customer reviews, shared by the homepage and every product page.
 *
 * One row, holding every review in the order they were left, travelling on
 * its own and scrollable by hand. The same cards are shown at every screen
 * width; only how many fit changes.
 */
export function ReviewsSection({
  heading,
  subheading,
  reviews,
  // Threaded through from the product page so the "write a review" link can
  // arrive with the product already filled in — see ProductReviews.tsx. Left
  // unset on the homepage, where there's no single product to attach it to.
  productTitle,
}: {
  heading: string;
  subheading?: string;
  reviews: Review[];
  productTitle?: string;
}) {
  const t = useT();
  if (!reviews.length) return null;

  const writeReviewHref = productTitle
    ? `/reviews?product=${encodeURIComponent(productTitle)}`
    : '/reviews';

  return (
    <section className="reviews">
      <div className="reviews__head">
        <h2 className="reviews__title">{heading}</h2>
        {subheading ? <p className="reviews__subtitle">{subheading}</p> : null}
      </div>

      <div className="reviews__rows">
        <ReviewRow reviews={reviews} />
      </div>

      <div className="reviews__cta">
        <p>{t('reviews.ctaText')}</p>
        <Link to={writeReviewHref} className="btn btn--outline">
          {t('reviews.ctaButton')}
        </Link>
      </div>
    </section>
  );
}
