import {Await, Link, useLoaderData} from 'react-router';
import {Suspense, useState} from 'react';
import type {Route} from './+types/_index';
import type {
  HomeProductFragment,
  RedaHomeCollectionsQuery,
} from 'storefrontapi.generated';
import {AnimatedHero} from '~/components/reda/AnimatedHero';
import {CollectionsSlider} from '~/components/reda/CollectionsSlider';
import {ProductItem} from '~/components/reda/ProductItem';
import {ReviewCarousel} from '~/components/reviews/ReviewCarousel';
import {SetsGrid} from '~/components/sets/SetsGrid';
import {MatchYourPerson} from '~/components/sets/MatchYourPerson';
import {loadSetProducts, SET_PRODUCT_HANDLE} from '~/lib/sets';
import type {Review} from '~/data/reviews';
import {HelpFaq} from '~/components/HelpFaq';
import {CommunitySections} from '~/components/CommunitySections';
import {Newsletter} from '~/components/Newsletter';
import {Reveal} from '~/components/Reveal';
import {BRAND} from '~/config/brand';
import {withoutAutoCollections} from '~/lib/collections';
import {
  HOME_COLLECTION_FRAGMENT,
  HOME_PRODUCT_FRAGMENT,
} from '~/lib/homeSections';
import {loadReviews} from '~/lib/reviews';
import {seoMeta, originFromMatches} from '~/lib/seo';
import {useT} from '~/lib/i18n';

/**
 * Homepage — the Reda Studio homepage (redastudiofr/reda-studio,
 * app/routes/_index.tsx), with Hustle Studio's photos and Shopify data:
 * hero, collections slider, every product, real reviews, help, newsletter.
 * The collection banners (photo + product slider) are left out on purpose.
 * Left out: Reda's Trustpilot badge, pack offer and community photos.
 * Styles: reda-home.css, scoped under `.rhome`.
 */

/**
 * The grid shows the best sellers first (Shopify's BEST_SELLING order), four
 * rows on a computer, five on a phone; the rest wait behind "view all
 * products" (the rows are capped in on.css, per breakpoint). Ten is the
 * smallest cap: fewer products than that need no button.
 */
const SMALLEST_CAP = 10;

const HERO_IMAGE_MOBILE = {
  src: '/brand/hero-mobile-hoodie-black.jpg',
  alt: 'Black hoodie and joggers worn with a crossbody bag and a silver suitcase, in a concrete hall',
};

// Served exactly as supplied (no re-encoding, no resizing) and shown whole.
const HERO_IMAGE_DESKTOP = {
  src: '/brand/hero-desktop-hoodie-black.webp',
  alt: 'Black hoodie and joggers worn with a crossbody bag and a silver suitcase, by concrete steps',
};

/** The footer leaves out its community block: this page shows it itself. */
export const handle = {communityInPage: true};

export const meta: Route.MetaFunction = ({matches}) =>
  seoMeta({path: '/', origin: originFromMatches(matches)});

export function links() {
  return [
    {
      rel: 'preload',
      as: 'image',
      href: HERO_IMAGE_MOBILE.src,
      media: '(max-width: 47.99em)',
    },
    {
      rel: 'preload',
      as: 'image',
      href: HERO_IMAGE_DESKTOP.src,
      media: '(min-width: 48em)',
    },
  ];
}

export async function loader({context}: Route.LoaderArgs) {
  const {storefront} = context;
  const {collections} = await storefront.query(REDA_HOME_COLLECTIONS_QUERY);
  const visible = withoutAutoCollections(collections.nodes);

  // Products of these Shopify collections (the watches) stay on their
  // collection page and out of this grid.
  const hiddenIds = Promise.all(
    HOME_HIDDEN_COLLECTIONS.map((handle) =>
      storefront
        .query(HIDDEN_COLLECTION_PRODUCTS_QUERY, {variables: {handle}})
        .then((response) =>
          (response.collection?.products.nodes ?? []).map(
            (node: {id: string}) => node.id,
          ),
        )
        .catch(() => [] as string[]),
    ),
  ).then((lists) => new Set(lists.flat()));

  const allProducts = Promise.all([
    storefront.query(REDA_ALL_PRODUCTS_QUERY, {variables: {first: 100}}),
    hiddenIds,
  ])
    // The Shopify "set 07" products are sold through the sets slider
    // below, not in this grid.
    .then(([response, hidden]) =>
      response.products.nodes.filter(
        (product: HomeProductFragment) =>
          !SET_PRODUCT_HANDLE.test(product.handle) && !hidden.has(product.id),
      ),
    )
    .catch((error: Error) => {
      console.error(error);
      return [] as HomeProductFragment[];
    });

  const reviews = loadReviews(storefront).catch(() => []);
  const sets = loadSetProducts(storefront);

  return {collections: visible, allProducts, reviews, sets};
}

export default function Homepage() {
  const data = useLoaderData<typeof loader>();
  const t = useT();

  return (
    <div className="home rhome">
      <AnimatedHero
        layout="top"
        imageMobile={HERO_IMAGE_MOBILE}
        imageDesktop={HERO_IMAGE_DESKTOP}
        eyebrow={t('home.eyebrow')}
        title={BRAND.name}
        // The brand name stays the page's heading for search engines and
        // screen readers, but is not shown on the banner.
        hideTitle
        ctaButton={{text: t('home.shopNow'), href: '/collections'}}
        secondaryCta={{text: t('home.ourStory'), href: '/about'}}
      />

      <CollectionsSlider collections={data.collections} />

      <AllProducts products={data.allProducts} />

      {/* The 07 sets, as a slider, under every product. */}
      <Suspense fallback={null}>
        <Await resolve={data.sets}>
          {(sets) => <SetsGrid products={sets} viewAll rail />}
        </Await>
      </Suspense>

      <MatchYourPerson />

      <Suspense fallback={null}>
        <Await resolve={data.reviews}>
          {(reviews) =>
            reviews.length ? (
              <div id="reviews">
                <ReviewCarousel
                  heading={t('reviews.carouselTitle')}
                  subheading={t('reviews.carouselSubtitle')}
                  reviews={reviews}
                />
              </div>
            ) : null
          }
        </Await>
      </Suspense>

      {/* "become part of the community" and "follow us", here rather than in
          the footer (see `handle`). */}
      <CommunitySections />

      <HelpFaq />

      <Reveal as="section">
        <Newsletter />
      </Reveal>
    </div>
  );
}

function AllProducts({products}: {products: Promise<HomeProductFragment[]>}) {
  const t = useT();
  // The rest of the grid waits behind "view all products" (rows capped per
  // breakpoint in on.css, .product-grid--capped).
  const [expanded, setExpanded] = useState(false);

  return (
    <section aria-labelledby="catalogue-heading">
      <Reveal as="section">
        <h2 id="catalogue-heading" className="section-title">
          {t('home.allProducts')}
        </h2>
      </Reveal>
      <Suspense fallback={<div className="product-grid" aria-hidden="true" />}>
        <Await resolve={products}>
          {(nodes) => (
            <>
              <div
                className={`product-grid product-grid--capped ${
                  expanded ? 'product-grid--expanded' : ''
                }`}
              >
                {nodes.map((product, index) => (
                  <ProductItem
                    key={product.id}
                    product={product}
                    loading={index < 4 ? 'eager' : undefined}
                  />
                ))}
              </div>
              {!expanded && nodes.length > SMALLEST_CAP && (
                <button
                  type="button"
                  className="view-more-mobile home-show-all"
                  data-count={nodes.length}
                  onClick={() => setExpanded(true)}
                >
                  {t('home.showAll')}
                </button>
              )}
            </>
          )}
        </Await>
      </Suspense>
      <div className="view-all">
        <Link to="/collections/all">{t('home.viewAll')}</Link>
      </div>
    </section>
  );
}

export type RedaHomeCollection =
  RedaHomeCollectionsQuery['collections']['nodes'][number];

const REDA_HOME_COLLECTIONS_QUERY = `#graphql
  query RedaHomeCollections($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    collections(first: 50, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...HomeCollection
      }
    }
  }
  ${HOME_COLLECTION_FRAGMENT}
` as const;

/** Shopify collections whose products are not shown in the homepage grid. */
const HOME_HIDDEN_COLLECTIONS = ['whatch'];

const HIDDEN_COLLECTION_PRODUCTS_QUERY = `#graphql
  query HomeHiddenCollectionProducts(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: 250) {
        nodes {
          id
        }
      }
    }
  }
` as const;

const REDA_ALL_PRODUCTS_QUERY = `#graphql
  query RedaAllProducts(
    $country: CountryCode
    $language: LanguageCode
    $first: Int
  ) @inContext(country: $country, language: $language) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
        ...HomeProduct
      }
    }
  }
  ${HOME_PRODUCT_FRAGMENT}
` as const;
