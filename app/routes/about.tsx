import {Link} from 'react-router';
import type {Route} from './+types/about';
import {Reveal} from '~/components/Reveal';
import {useT} from '~/lib/i18n';
import {seoMeta, originFromMatches} from '~/lib/seo';
import {BRAND} from '~/config/brand';

export const meta: Route.MetaFunction = ({matches}) =>
  seoMeta({
    title: 'our story',
    path: '/about',
    origin: originFromMatches(matches),
  });

/**
 * Our story, laid out like Reda Studio's (the same sections, in the same
 * order): a title and an intro, a large photo, "the design", a pull quote,
 * three pillars, a second photo, "the detail", and a closing panel. The
 * words are the shop's own (dictionary story.*), nothing added.
 */
export default function About() {
  const t = useT();

  return (
    <div className="about-rd">
      <div className="about-rd__split about-rd__hero" data-side="text-left">
        <header className="about-rd__intro">
          <Reveal>
            <p className="about-rd__eyebrow">{t('story.eyebrow')}</p>
            <h1 className="about-rd__title">
              <span className="brand-wordmark" aria-hidden="true" />
              <span className="sr-only">{BRAND.name}</span>
            </h1>
            <p className="about-rd__lead">{t('story.lead')}</p>
          </Reveal>
        </header>

        <Reveal as="figure" className="about-rd__split-photo">
          <img
            src="/brand/about-story-1.webp"
            alt="A streetwear look worn in front of a building, a white long-sleeve top and dark wide-leg jeans"
            loading="lazy"
            decoding="async"
          />
        </Reveal>
      </div>

      <div className="about-rd__split" data-side="image-left">
        <Reveal as="figure" className="about-rd__split-photo">
          <img
            src="/brand/about-story-2.webp"
            alt="A look in a grey denim jacket and jeans, in a Parisian apartment"
            loading="lazy"
            decoding="async"
          />
        </Reveal>
        <Reveal as="section" className="about-rd__block">
          <p className="about-rd__eyebrow">{t('story.chapter1Title')}</p>
          <h2 className="about-rd__heading">{t('story.chapter1Title')}</h2>
          <p className="about-rd__text">{t('story.chapter1Body')}</p>
        </Reveal>
      </div>

      <Reveal as="section" className="about-rd__quote">
        <p>&ldquo;{t('story.manifesto')}&rdquo;</p>
      </Reveal>

      <Reveal as="section" className="about-rd__pillars">
        <p className="about-rd__eyebrow">{t('story.chapter2Title')}</p>
        <div className="about-rd__columns">
          {([2, 3, 5] as const).map((n) => (
            <div className="about-rd__column" key={n}>
              <h3>{t(`story.chapter${n}Title`)}</h3>
              <p>{t(`story.chapter${n}Body`)}</p>
            </div>
          ))}
        </div>
      </Reveal>

      <div className="about-rd__split" data-side="text-left">
        <Reveal as="section" className="about-rd__block">
          <p className="about-rd__eyebrow">{t('story.chapter4Title')}</p>
          <h2 className="about-rd__heading">{t('story.chapter4Title')}</h2>
          <p className="about-rd__text">{t('story.chapter4Body')}</p>
        </Reveal>
        <Reveal as="figure" className="about-rd__split-photo">
          <img
            src="/brand/about-story-3.webp"
            alt="A look in a black hoodie and grey jeans, seated in a room with wooden door and curtains"
            loading="lazy"
            decoding="async"
          />
        </Reveal>
      </div>

      <Reveal as="section" className="about-rd__cta">
        <h2>{t('story.ctaTitle')}</h2>
        <p>{t('story.ctaBody')}</p>
        <div className="about-rd__actions">
          <Link
            to="/collections/all"
            prefetch="intent"
            className="about-rd__btn about-rd__btn--dark"
          >
            {t('story.ctaShop')}
          </Link>
          <Link to="/contact" prefetch="intent" className="about-rd__btn">
            {t('story.ctaContact')}
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
