import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {StarRating} from '~/components/StarRating';
import {RailArrows} from '~/components/RailArrows';
import {useT} from '~/lib/i18n';
import type {Review} from '~/data/reviews';

/**
 * The shop's reviews as a carousel: the card in the middle stands out, the
 * others fade back on either side. A swipe, a drag or the arrows move it.
 * Every card shows only what the review really has: the stars, the words,
 * the name, the place and the date — nothing is added.
 */
export function ReviewCarousel({
  reviews,
  heading,
  subheading,
  summarySlot,
}: {
  reviews: Review[];
  heading: string;
  subheading?: string;
  /** Replaces the average and spread above the carousel (product page). */
  summarySlot?: ReactNode;
}) {
  const t = useT();
  const track = useRef<HTMLUListElement | null>(null);
  const [active, setActive] = useState(0);

  const slides = () =>
    Array.from(
      track.current?.querySelectorAll<HTMLElement>('.review-carousel__slide') ??
        [],
    );

  // Moves on by itself; a touch, a drag, a hover or the arrows hold it for a
  // while, and it is still while the carousel is off screen.
  const pausedUntil = useRef(0);
  useEffect(() => {
    if (reviews.length < 2) return;
    const hold = () => {
      pausedUntil.current = performance.now() + 6000;
    };
    const node = track.current;
    node?.addEventListener('pointerdown', hold, {passive: true});
    node?.addEventListener('wheel', hold, {passive: true});
    node?.addEventListener('mouseenter', hold);
    let onScreen = false;
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    if (node) seen.observe(node);
    const timer = window.setInterval(() => {
      if (
        !onScreen ||
        document.hidden ||
        performance.now() < pausedUntil.current
      )
        return;
      setActive((current) => {
        const next = (current + 1) % reviews.length;
        const track_ = track.current;
        const slide = track_?.querySelectorAll<HTMLElement>(
          '.review-carousel__slide',
        )[next];
        if (track_ && slide) {
          track_.scrollTo({
            left:
              slide.offsetLeft - (track_.clientWidth - slide.offsetWidth) / 2,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 4500);
    return () => {
      window.clearInterval(timer);
      seen.disconnect();
      node?.removeEventListener('pointerdown', hold);
      node?.removeEventListener('wheel', hold);
      node?.removeEventListener('mouseenter', hold);
    };
  }, [reviews.length]);

  useEffect(() => {
    const node = track.current;
    if (!node) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const middle = node.scrollLeft + node.clientWidth / 2;
      let best = 0;
      let bestDistance = Infinity;
      slides().forEach((slide, index) => {
        const centre = slide.offsetLeft + slide.offsetWidth / 2;
        const distance = Math.abs(centre - middle);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    node.addEventListener('scroll', onScroll, {passive: true});
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener('scroll', onScroll);
    };
  }, [reviews.length]);

  const go = (index: number) => {
    const node = track.current;
    const slide = slides()[index];
    if (!node || !slide) return;
    node.scrollTo({
      left: slide.offsetLeft - (node.clientWidth - slide.offsetWidth) / 2,
      behavior: 'smooth',
    });
  };

  const step = (delta: number) => {
    const count = reviews.length;
    go((active + delta + count) % count);
  };

  // Average and spread of the shop's real reviews — the same ones shown.
  const summary = useMemo(() => {
    const rated = reviews.filter((review) => review.rating > 0);
    const total = rated.length;
    const average = total
      ? Math.round((rated.reduce((sum, r) => sum + r.rating, 0) / total) * 10) /
        10
      : 0;
    // 4.5 counts with the 4s, 3.5 with the 3s, and so on.
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: rated.filter((r) =>
        star === 5 ? r.rating >= 5 : r.rating >= star && r.rating < star + 1,
      ).length,
    }));
    return {average, total, counts};
  }, [reviews]);

  if (!reviews.length) return null;

  return (
    <section
      className="review-carousel"
      aria-labelledby="review-carousel-title"
    >
      <header className="review-carousel__head">
        <h2 id="review-carousel-title" className="review-carousel__title">
          {heading}
        </h2>
        {subheading && (
          <p className="review-carousel__subtitle">{subheading}</p>
        )}
      </header>

      {summarySlot ?? (
        <div
          className="review-carousel__summary"
          aria-label={t('reviews.summaryLabel')}
        >
          <div className="review-carousel__average">
            <span className="review-carousel__big">
              {summary.average.toFixed(1)}
            </span>
            <span className="review-carousel__of">/5</span>
            <StarRating
              rating={summary.average}
              className="review-carousel__avg-stars"
            />
          </div>
          <ul className="review-carousel__spread">
            {summary.counts.map((row) => (
              <li key={row.star}>
                <span>{row.star}</span>
                <span className="review-carousel__bar" aria-hidden="true">
                  <span
                    style={{
                      width: summary.total
                        ? `${(row.count / summary.total) * 100}%`
                        : '0%',
                    }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="review-carousel__viewport">
        <ul className="review-carousel__track" ref={track} aria-label={heading}>
          {reviews.map((review, index) => {
            const name = review.name ?? t('reviews.anonymous');
            const meta = [review.location, review.date]
              .filter(Boolean)
              .join(' · ');
            return (
              <li
                key={review.id}
                className="review-carousel__slide"
                data-active={index === active ? 'true' : undefined}
              >
                <article className="review-carousel__card">
                  <div className="review-carousel__who">
                    <span
                      className="review-carousel__avatar"
                      aria-hidden="true"
                    >
                      {name.trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="review-carousel__name">{name}</span>
                  </div>
                  <div className="review-carousel__rating">
                    <StarRating
                      rating={review.rating}
                      className="review-carousel__stars"
                    />
                    <span className="review-carousel__score">
                      {review.rating}/5
                    </span>
                  </div>
                  {review.title && (
                    <h3 className="review-carousel__headline">
                      {review.title}
                    </h3>
                  )}
                  {review.text && (
                    <p className="review-carousel__text">{review.text}</p>
                  )}
                  {meta && <p className="review-carousel__meta">{meta}</p>}
                </article>
              </li>
            );
          })}
        </ul>
        {reviews.length > 1 && (
          <RailArrows
            onPrev={() => step(-1)}
            onNext={() => step(1)}
            prevLabel={t('rail.prevProduct')}
            nextLabel={t('rail.nextProduct')}
          />
        )}
      </div>
    </section>
  );
}
