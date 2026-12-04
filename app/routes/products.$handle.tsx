import {Await, redirect, useLoaderData} from 'react-router';
import {Suspense} from 'react';
import type {Route} from './+types/products.$handle';
import {
  getSelectedProductOptions,
  Analytics,
  useOptimisticVariant,
  getProductOptions,
  getAdjacentAndFirstAvailableVariants,
  useSelectedOptionInUrlParam,
} from '@shopify/hydrogen';
import {ProductGallery} from '~/components/ProductGallery';
import {ProductPurchase} from '~/components/ProductPurchase';
import {ProductDescription} from '~/components/ProductDescription';
import {VisionSection} from '~/components/VisionSection';
import {CommunityV2} from '~/components/CommunityV2';
import {BundleOffer} from '~/components/BundleOffer';
import {isOfferProduct, OFFER_PRODUCT_HANDLES} from '~/lib/offers';
import type {SizeEntry} from '~/components/ProductSizeGuide';
import {Accordion} from '~/components/Accordion';
import {ProductReviews} from '~/components/ProductReviews';
import {RelatedProductsRail} from '~/components/RelatedProductsRail';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {getProductFaq} from '~/data/faq';
import {getProductSheet} from '~/data/productSheets';
import {parseRating} from '~/lib/rating';
import {
  demoRatingsEnabled,
  fallbackRating,
  reviewCountForProduct,
} from '~/data/reviews';
import {isPreorderHandle} from '~/lib/preorder';
import {useI18n, useT} from '~/lib/i18n';
import {
  EXTRA_GALLERY_IMAGES,
  isProductVisible,
  MAIN_PRODUCT_PATH,
} from '~/lib/visibleProducts';

export const meta: Route.MetaFunction = ({data}) => {
  const product = data?.product;
  return [
    {title: `reda studio | ${product?.title ?? ''}`},
    {
      name: 'description',
      content:
        product?.seo?.description || product?.description?.slice(0, 155) || '',
    },
    {rel: 'canonical', href: `/products/${product?.handle}`},
  ];
};

export async function loader(args: Route.LoaderArgs) {
  const criticalData = await loadCriticalData(args);
  const deferredData = loadDeferredData(
    args,
    criticalData.product.id,
    criticalData.product.handle,
  );
  return {...deferredData, ...criticalData};
}

async function loadCriticalData({context, params, request}: Route.LoaderArgs) {
  const {handle} = params;
  const {storefront} = context;

  if (!handle) {
    throw new Error('Expected product handle to be defined');
  }

  const [{product}] = await Promise.all([
    storefront.query(PRODUCT_QUERY, {
      variables: {handle, selectedOptions: getSelectedProductOptions(request)},
    }),
  ]);

  if (!product?.id) {
    throw new Response(null, {status: 404});
  }

  // Nouvelle version : un produit masqué renvoie vers celui qui reste en
  // vente (app/lib/visibleProducts.ts).
  if (!isProductVisible(product.handle)) {
    throw redirect(MAIN_PRODUCT_PATH, 302);
  }

  redirectIfHandleIsLocalized(request, {handle, data: product});

  return {
    product,
    demoRatings: demoRatingsEnabled(context.env, request),
  };
}

const MAX_RECOMMENDATIONS = 16;

/**
 * Shopify's `productRecommendations` often returns fewer than a full row (and
 * nothing at all for a brand-new product). To keep the row filled we top it up
 * with best sellers, de-duplicated and with the current product removed — real
 * catalogue products either way, never placeholders.
 */
function loadDeferredData(
  {context, request}: Route.LoaderArgs,
  productId: string,
  handle: string,
) {
  const demoRatings = demoRatingsEnabled(context.env, request);
  const recommended = Promise.all([
    context.storefront
      .query(PRODUCT_RECOMMENDATIONS_QUERY, {variables: {productId}})
      .catch((error: Error) => {
        console.error(error);
        return null;
      }),
    context.storefront
      .query(FALLBACK_PRODUCTS_QUERY, {variables: {first: 30}})
      .catch((error: Error) => {
        console.error(error);
        return null;
      }),
  ]).then(([recos, fallback]) => {
    const seen = new Set<string>([productId]);
    const merged = [];
    for (const item of [
      ...(recos?.productRecommendations ?? []),
      ...(fallback?.products?.nodes ?? []),
    ]) {
      // Recommending something the visitor can't actually buy defeats the
      // point of the row, so an out-of-stock product is skipped rather than
      // shown with a "sold out" badge here.
      if (
        !item ||
        seen.has(item.id) ||
        item.handle === handle ||
        !item.availableForSale ||
        !isProductVisible(item.handle)
      ) {
        continue;
      }
      seen.add(item.id);
      merged.push(item);
      if (merged.length >= MAX_RECOMMENDATIONS) break;
    }

    /*
     * Ratings for this row — see docs/synthetic-ratings.md for why it shows
     * numbers beyond what Shopify's real review metafields provide here, at
     * the store owner's explicit, informed request. A real metafield rating
     * always wins and is never touched. Failing that, each item gets exactly
     * the summary its own product page shows: the average of a per-product
     * number of illustrative reviews (reviewCountForProduct), so the scores
     * spread across the range instead of every card reading the same, and a
     * product added days ago doesn't claim a dozen reviews already.
     */
    return merged.map((item) => {
      if (parseRating(item.rating, item.ratingCount)) return item;

      const rating = fallbackRating(item.id, item.createdAt, demoRatings);
      if (!rating) return item;
      return {
        ...item,
        rating: {value: String(rating.value)},
        ratingCount: {value: String(rating.count)},
      };
    });
  });

  /*
   * The pieces the customer can choose from as the second half of the pair.
   *
   * Was a single hardcoded search for "casquette" — which made the offer look
   * like a cap promotion when it has never been one: the Shopify discount
   * applies to any second item. Now it offers a real choice, drawn from the
   * catalogue, and the customer picks.
   */
  // Nouvelle version : les pièces que l'offre couvre, demandées une par une
  // (OFFER_PRODUCT_HANDLES), et non plus les 12 meilleures ventes de toute la
  // boutique, où l'autre longsleeve n'était pas.
  const pairChoices = Promise.all(
    OFFER_PRODUCT_HANDLES.filter((offerHandle) => offerHandle !== handle).map(
      (offerHandle) =>
        context.storefront
          .query(PAIR_CHOICE_QUERY, {variables: {handle: offerHandle}})
          .then((data) => data?.product ?? null),
    ),
  )
    .then((nodes) =>
      nodes
        .flatMap((node) => (node ? [node] : []))
        .filter(
          (node) =>
            // Never offer the product the customer is already looking at,
            // never offer something that can't be bought, and never offer a
            // product that's pre-order only (see app/lib/preorder.ts) — this
            // pair-add goes through the same cart action a direct add-to-cart
            // would, so it's the same purchase, just one page removed.
            node.handle !== handle &&
            !isPreorderHandle(node.handle) &&
            isProductVisible(node.handle) &&
            // Seules les pièces que ROYAL15 couvre (app/lib/offers.ts).
            isOfferProduct(node.handle) &&
            node.availableForSale &&
            node.variants?.nodes?.some((variant) => variant.availableForSale),
        )
        .map((node) => {
          const variant = node.variants.nodes.find(
            (candidate) => candidate.availableForSale,
          )!;
          return {
            id: node.id,
            title: node.title,
            handle: node.handle,
            featuredImage: node.featuredImage,
            variantId: variant.id,
            price: variant.price,
          };
        })
        .slice(0, MAX_PAIR_CHOICES),
    )
    .catch((error: Error) => {
      console.error(error);
      return [];
    });

  return {recommended, pairChoices};
}

/** First sentence of the product description, for the short blurb in the buy box. */
function shortenDescription(description: string): string {
  const trimmed = description.trim();
  if (!trimmed) return '';
  const firstSentence = trimmed.split(/(?<=[.!?])\s/)[0];
  const blurb = firstSentence.length > 20 ? firstSentence : trimmed;
  return blurb.length > 180 ? `${blurb.slice(0, 177).trimEnd()}…` : blurb;
}

export default function Product() {
  const {product, recommended, pairChoices, demoRatings} =
    useLoaderData<typeof loader>();

  const selectedVariant = useOptimisticVariant(
    product.selectedOrFirstAvailableVariant,
    getAdjacentAndFirstAvailableVariants(product),
  );

  useSelectedOptionInUrlParam(selectedVariant.selectedOptions);

  const productOptions = getProductOptions({
    ...product,
    selectedOrFirstAvailableVariant: selectedVariant,
  });

  const t = useT();
  const {locale} = useI18n();
  const {title, description, descriptionHtml, vendor} = product;
  const sheet = getProductSheet(product.handle, locale);

  // One number for the whole page: the buy box's star rating is the average
  // of exactly the reviews listed further down, and says so.
  const reviewCount = reviewCountForProduct(product.id, product.createdAt);

  const galleryImages = [
    ...(product.images.nodes.length
      ? product.images.nodes
      : selectedVariant?.image
        ? [selectedVariant.image]
        : []),
    // Nouvelle version : les photos portées du propriétaire (visibleProducts.ts).
    ...(EXTRA_GALLERY_IMAGES[product.handle] ?? []),
  ];

  const available = Boolean(selectedVariant?.availableForSale);

  // Scoped to exactly one product handle — see app/lib/preorder.ts. Every
  // other product's buy box, bundle offer and cart behaviour is untouched.
  const preorder = isPreorderHandle(product.handle);

  // Real size values for this product, with their live availability. Used by
  // the size guide; empty for products that have no size option at all.
  const sizeOption = productOptions.find((option) =>
    /taille|size|pointure/i.test(option.name),
  );
  const sizes: SizeEntry[] = (sizeOption?.optionValues ?? []).map((value) => ({
    name: value.name,
    available: value.available,
    selected: value.selected,
    query: value.variantUriQuery,
  }));

  return (
    <div className="pdp">
      {/* Gallery + buy box only. A sticky element is clamped to its grid
          CONTAINER's box (not to its own grid area), so every section that
          comes after the gallery must stay OUTSIDE this wrapper — otherwise
          the sticky panel can travel down over them. */}
      <div className="pdp__main">
        <div className="pdp__gallery">
          <ProductGallery images={galleryImages} title={title} />
        </div>

        <aside className="pdp__buy">
          <ProductPurchase
            title={title}
            price={selectedVariant?.price}
            compareAtPrice={selectedVariant?.compareAtPrice}
            productOptions={productOptions}
            sizes={sizes}
            sizeGuideProduct={{handle: product.handle, title, description}}
            available={available}
            quantityAvailable={selectedVariant?.quantityAvailable ?? null}
            productId={product.id}
            shortDescription={shortenDescription(description ?? '')}
            variantId={selectedVariant?.id}
            preorder={preorder}
            handle={product.handle}
            sizeLabel={
              selectedVariant?.selectedOptions?.find((option) =>
                /size|taille/i.test(option.name),
              )?.value ?? ''
            }
            rating={
              // A real review app's score always wins; otherwise we summarise
              // the reviews actually displayed further down the page — drawn
              // from fewer of them for a product that hasn't been live long
              // enough to plausibly have a dozen reviews yet.
              parseRating(product.rating, product.ratingCount) ??
              fallbackRating(product.id, product.createdAt, demoRatings)
            }
          />

          {/* The "take two" box, on every product — the pack is sold on the
              homepage and /pack, never here. Skipped during pre-order: it
              exists to add a product to the cart, which is exactly what is
              not allowed yet. */}
          {/* Et seulement sur les pièces que l'offre couvre : ROYAL15 ne
              s'applique qu'à deux Royal Longsleeve (app/lib/offers.ts). */}
          {!preorder && isOfferProduct(product.handle) && (
            <Suspense fallback={null}>
              <Await resolve={pairChoices}>
                {(choices) => (
                  <BundleOffer
                    productTitle={title}
                    productImage={
                      product.images.nodes[0] ?? selectedVariant?.image
                    }
                    productPrice={selectedVariant?.price}
                    productVariantId={selectedVariant?.id}
                    // Nouvelle version : un seul produit en vente, donc la
                    // deuxième pièce de l'offre est ce même produit, dans la
                    // taille choisie (2e à −15 %, app/lib/offers.ts).
                    // La deuxième pièce : la même, dans la taille choisie, puis
                    // les autres pièces que l'offre couvre (app/lib/offers.ts).
                    choices={[
                      {
                        id: product.id,
                        title,
                        handle: product.handle,
                        featuredImage:
                          product.images.nodes[0] ?? selectedVariant?.image,
                        variantId: selectedVariant?.id,
                        price: selectedVariant?.price,
                      },
                      ...choices,
                    ]}
                    available={available}
                  />
                )}
              </Await>
            </Suspense>
          )}

          {/* Description, characteristics and FAQ sit in the right column,
              directly under the payment buttons. */}
          <div className="pdp__details">
            {descriptionHtml && (
              <section className="pdp__section">
                <ProductDescription
                  html={descriptionHtml}
                  intro={shortenDescription(description ?? '')}
                />
              </section>
            )}

            {/* Fiche produit : description, matière, guide des tailles. Les
                informations n'ont pas encore été fournies par le
                propriétaire : remplies depuis la description Shopify du
                produit (app/data/productSheets.ts) ; une ligne sans
                information dit « À COMPLÉTER » plutôt que d'inventer une
                matière, un grammage ou des mesures. */}
            <section className="pdp__section">
              <h2 className="pdp__section-title">{t('product.sheetTitle')}</h2>
              <div className="pdp__accordions">
                {(
                  [
                    ['product.sheetDescription', sheet.description],
                    ['product.sheetMaterial', sheet.material],
                    ['product.sheetSizeGuide', sheet.sizeGuide],
                  ] as const
                ).map(([key, value]) => (
                  <Accordion key={key} title={t(key)}>
                    <p>{value ?? t('common.toComplete')}</p>
                  </Accordion>
                ))}
              </div>
            </section>

            <section className="pdp__section">
              <h2 className="pdp__section-title">{t('product.faqTitle')}</h2>
              <div className="pdp__accordions">
                {getProductFaq(t, description ?? '').map((item) => (
                  <Accordion key={item.question} title={item.question}>
                    <p>{item.answer}</p>
                  </Accordion>
                ))}
              </div>
            </section>
          </div>
        </aside>
      </div>

      {/* Plus de rangée « produit porté » (ProductWornVideos) ni de vidéos
          sur la page produit : retirées à la demande du propriétaire. */}

      <Suspense fallback={null}>
        <Await resolve={recommended}>
          {(items) =>
            items.length ? <RelatedProductsRail items={items} /> : null
          }
        </Await>
      </Suspense>

      <VisionSection />

      {/* Nouvelle version : le bloc communauté, puis les avis en dessous,
          comme sur l'accueil. */}
      <CommunityV2 showVideos={false} />

      <div className="pdp__reviews">
        <ProductReviews
          productId={product.id}
          productTitle={title}
          count={reviewCount}
        />
      </div>

      {/* Plus de tuiles de collections en fin de page dans la nouvelle
          version : les collections renvoient au seul produit montré
          (app/lib/visibleProducts.ts). */}

      <Analytics.ProductView
        data={{
          products: [
            {
              id: product.id,
              title: product.title,
              price: selectedVariant?.price.amount || '0',
              vendor: product.vendor,
              variantId: selectedVariant?.id || '',
              variantTitle: selectedVariant?.title || '',
              quantity: 1,
            },
          ],
        }}
      />
    </div>
  );
}

const PRODUCT_VARIANT_FRAGMENT = `#graphql
  fragment ProductVariant on ProductVariant {
    availableForSale
    quantityAvailable
    compareAtPrice {
      amount
      currencyCode
    }
    id
    image {
      __typename
      id
      url
      altText
      width
      height
    }
    price {
      amount
      currencyCode
    }
    product {
      title
      handle
    }
    selectedOptions {
      name
      value
    }
    sku
    title
    unitPrice {
      amount
      currencyCode
    }
  }
` as const;

const PRODUCT_FRAGMENT = `#graphql
  fragment Product on Product {
    id
    title
    vendor
    handle
    descriptionHtml
    description
    # Age-gates the illustrative-review fallback below — see reviewCountForAge.
    createdAt
    # Standard Shopify review metafields, written by review apps. Absent when
    # the shop has no review app — no rating is then shown at all.
    rating: metafield(namespace: "reviews", key: "rating") {
      value
    }
    ratingCount: metafield(namespace: "reviews", key: "rating_count") {
      value
    }
    encodedVariantExistence
    encodedVariantAvailability
    images(first: 12) {
      nodes {
        id
        url
        altText
        width
        height
      }
    }
    options {
      name
      optionValues {
        name
        firstSelectableVariant {
          ...ProductVariant
        }
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
      }
    }
    selectedOrFirstAvailableVariant(selectedOptions: $selectedOptions, ignoreUnknownOptions: true, caseInsensitiveMatch: true) {
      ...ProductVariant
    }
    adjacentVariants (selectedOptions: $selectedOptions) {
      ...ProductVariant
    }
    seo {
      description
      title
    }
  }
  ${PRODUCT_VARIANT_FRAGMENT}
` as const;

const PRODUCT_QUERY = `#graphql
  query Product(
    $country: CountryCode
    $handle: String!
    $language: LanguageCode
    $selectedOptions: [SelectedOptionInput!]!
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      ...Product
    }
  }
  ${PRODUCT_FRAGMENT}
` as const;

const RECO_PRODUCT_FRAGMENT = `#graphql
  fragment RecoMoney on MoneyV2 {
    amount
    currencyCode
  }
  fragment RecoProduct on Product {
    id
    title
    handle
    availableForSale
    # Age-gates the illustrative-review fallback below — see reviewCountForAge.
    createdAt
    # Standard Shopify review metafields, written by review apps. Absent when
    # the shop has no review app — the UI then shows no rating at all.
    rating: metafield(namespace: "reviews", key: "rating") {
      value
    }
    ratingCount: metafield(namespace: "reviews", key: "rating_count") {
      value
    }
    featuredImage {
      id
      url
      altText
      width
      height
    }
    images(first: 2) {
      nodes {
        id
        url
        altText
        width
        height
      }
    }
    priceRange {
      minVariantPrice {
        ...RecoMoney
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        ...RecoMoney
      }
    }
    options {
      name
      optionValues {
        name
      }
    }
    variants(first: 20) {
      nodes {
        id
        availableForSale
        selectedOptions {
          name
          value
        }
        price {
          ...RecoMoney
        }
        compareAtPrice {
          ...RecoMoney
        }
      }
    }
  }
` as const;

const PRODUCT_RECOMMENDATIONS_QUERY = `#graphql
  query ProductRecommendations(
    $productId: ID!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    productRecommendations(productId: $productId) {
      ...RecoProduct
    }
  }
  ${RECO_PRODUCT_FRAGMENT}
` as const;

/**
 * How many pieces the offer proposes. Enough to feel like a real choice,
 * few enough that the box stays a box rather than a second catalogue.
 */
const MAX_PAIR_CHOICES = 6;

const PAIR_CHOICE_QUERY = `#graphql
  query PdpPairChoice(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
        id
        title
        handle
        availableForSale
        featuredImage {
          id
          url
          altText
          width
          height
        }
        variants(first: 10) {
          nodes {
            id
            availableForSale
            price {
              amount
              currencyCode
            }
          }
        }
    }
  }
` as const;

/** Tops the recommendation row up to a full set with real catalogue products. */
const FALLBACK_PRODUCTS_QUERY = `#graphql
  query PdpFallbackProducts(
    $first: Int
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
        ...RecoProduct
      }
    }
  }
  ${RECO_PRODUCT_FRAGMENT}
` as const;
