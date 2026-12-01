import {useLoaderData} from 'react-router';
import type {PointerEvent, ReactNode} from 'react';
import type {Route} from './+types/_index';
import {AnimatedHero} from '~/components/AnimatedHero';
import {CommunityV2} from '~/components/CommunityV2';
import {Reveal} from '~/components/Reveal';
import {Newsletter} from '~/components/Newsletter';
import {HomeReviews} from '~/components/HomeReviews';
import {HelpFaq} from '~/components/HelpFaq';
import {ProductItem} from '~/components/ProductItem';
import {MAIN_PRODUCT_QUERY} from '~/lib/homeProductQueries';
import {loadProductVideos} from '~/lib/productVideos';
import {VISIBLE_PRODUCT_HANDLES} from '~/lib/visibleProducts';
import {useT} from '~/lib/i18n';

/*
 * Nouvelle version : l'accueil n'a plus de slider de collections, plus de
 * grille « tous les produits », plus de vitrines de collections (automne
 * drop, summer, best seller) ni leurs bannières. Il montre la bannière, la
 * pièce seule, le bloc communauté repris de Hustle Studio, les avis, la FAQ
 * et la newsletter.
 */

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'reda studio'},
    {name: 'description', content: 'reda studio — minimalist essentials.'},
  ];
};

/**
 * Preload the hero image (LCP element on the homepage), one per breakpoint,
 * each behind the same media query the hero uses.
 */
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

// Les photos du Royal Longsleeve envoyées par le propriétaire (public/v2/) :
// la rue en paysage sur ordinateur, le studio blanc en vertical sur mobile.
const HERO_IMAGE_MOBILE = {
  src: '/v2/banner-mobile.webp',
  alt: 'Two men in the reda studio Royal Longsleeve, white with red embroidery on the sleeves, front and back, in a white studio',
};

const HERO_IMAGE_DESKTOP = {
  src: '/v2/banner-desktop.webp',
  alt: 'Two men in the reda studio Royal Longsleeve, white with red embroidery on the sleeves, on a city street in autumn',
};

export async function loader({context}: Route.LoaderArgs) {
  // Les pièces en vente, dans l'ordre de VISIBLE_PRODUCT_HANDLES : une
  // requête par pièce ; une qui ne répond pas est simplement absente.
  const productByHandle = (productHandle: string) =>
    context.storefront
      .query(MAIN_PRODUCT_QUERY, {variables: {handle: productHandle}})
      .catch((error: Error) => {
        console.error(error);
        return null;
      });
  // Et les vidéos de la fiche Shopify de la pièce principale.
  const [videos, ...results] = await Promise.all([
    loadProductVideos(context.storefront, VISIBLE_PRODUCT_HANDLES[0]),
    ...VISIBLE_PRODUCT_HANDLES.map(productByHandle),
  ]);
  const products = results.flatMap((result) =>
    result?.product ? [result.product] : [],
  );
  return {videos, products};
}

export default function Homepage() {
  const {videos, products} = useLoaderData<typeof loader>();
  const t = useT();

  return (
    <div className="home">
      <AnimatedHero
        imageMobile={HERO_IMAGE_MOBILE}
        imageDesktop={HERO_IMAGE_DESKTOP}
        badge={{
          mobile: '/images/trustpilot-1200-mobile.webp',
          desktop: '/images/trustpilot-1200-desktop.webp',
          alt: t('home.trustAlt'),
        }}
        eyebrow={t('home.eyebrow')}
        title="reda studio"
        description={t('home.tagline')}
        secondaryCta={{text: t('home.ourStory'), href: '/about'}}
      />

      {/* Les pièces en vente, toutes de la même taille, sur une ligne sur
          ordinateur et deux par ligne sur téléphone ; une carte s'enfonce
          quand on appuie dessus (PressableGrid). */}
      <section className="v2-products" aria-labelledby="v2-products-title">
        <h2 className="v2-products__title" id="v2-products-title">
          {t('v2.productsTitle')}
        </h2>
        {products.length > 0 && (
          <PressableGrid>
            {products.map((product) => (
              <ProductItem key={product.id} product={product} loading="lazy" />
            ))}
          </PressableGrid>
        )}
      </section>

      <CommunityV2 videos={videos} />

      {/* Sous le bloc communauté, à la demande du propriétaire. */}
      <HomeReviews />

      <HelpFaq />

      <Reveal as="section">
        <Newsletter />
      </Reveal>
    </div>
  );
}

/**
 * La grille des pièces, avec un retour au toucher : la carte sur laquelle on
 * appuie s'enfonce un peu (.is-pressed), puis revient en rebondissant au
 * relâché, pendant que la page produit se charge. Par délégation, sur la
 * grille : ProductItem n'en sait rien et reste le même ailleurs.
 */
function PressableGrid({children}: {children: ReactNode}) {
  const press = (event: PointerEvent<HTMLDivElement>) => {
    const card = (event.target as HTMLElement).closest('.product-card');
    card?.classList.add('is-pressed');
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    const card = (event.target as HTMLElement).closest('.product-card');
    card?.classList.remove('is-pressed');
  };

  return (
    <div
      className="v2-products__grid v2-products__row"
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerOut={release}
    >
      {children}
    </div>
  );
}
