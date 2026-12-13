/**
 * Product page — the Reda Studio product page (redastudiofr/reda-studio),
 * with Hustle Studio data: only real ratings and reviews, no offer without a
 * Hustle code, no pre-order. Components in app/components/reda/.
 */
import {Await, Link, useLoaderData} from 'react-router';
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
import {ProductGallery} from '~/components/reda/ProductGallery';
import {ProductPurchase} from '~/components/reda/ProductPurchase';
import {ProductDescription} from '~/components/reda/ProductDescription';
import {VisionSection} from '~/components/reda/VisionSection';
import {CollectionShowcase} from '~/components/reda/CollectionShowcase';
import {BundleOffer} from '~/components/reda/BundleOffer';
import type {SizeEntry} from '~/components/reda/ProductSizeGuide';
import {Accordion} from '~/components/reda/Accordion';
import {HelpFaq} from '~/components/HelpFaq';
import {TrustBanner} from '~/components/reviews/TrustBanner';
import {ReviewCarousel} from '~/components/reviews/ReviewCarousel';
import {Breadcrumbs} from '~/components/Breadcrumbs';
import {SETS} from '~/config/sets';
import {RelatedProductsRail} from '~/components/reda/RelatedProductsRail';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {getProductFaq} from '~/data/faq';
import {buildProductDetails} from '~/lib/productDetails';
import {ProductDetailsList} from '~/components/reda/ProductDetailsList';
import {parseRating} from '~/lib/reda/rating';
import {withoutAutoCollections} from '~/lib/collections';
import {loadReviews, reviewsForProduct} from '~/lib/reviews';
import {OFFER_ENABLED} from '~/lib/reda/offers';
import {seoMeta, originFromMatches} from '~/lib/seo';
import {isPreorderHandle} from '~/lib/reda/preorder';
import {useI18n, useT} from '~/lib/i18n';

/** Title, description and share image all come from the product in Shopify. */
export const meta: Route.MetaFunction = ({data, matches}) => {
  const product = data?.product;
  if (!product) return seoMeta({title: '404', noindex: true});
  return seoMeta({
    title: product.seo?.title || product.title,
    description: product.seo?.description || product.description,
    image: product.images.nodes[0]?.url,
    path: `/products/${product.handle}`,
    type: 'product',
    origin: originFromMatches(matches),
  });
};

export async function loader(args: Route.LoaderArgs) {
  // Started first so it runs alongside the product query: the stars next to
  // the title come from the real reviews (app/lib/reviews.ts).
  const allReviews = loadReviews(args.context.storefront).catch(
    (error: Error) => {
      console.error(error);
      return [];
    },
  );
  const criticalData = await loadCriticalData(args);
  const deferredData = loadDeferredData(
    args,
    criticalData.product.id,
    criticalData.product.handle,
  );
  const reviewRating = ratingFromReviews(
    reviewsForProduct(await allReviews, criticalData.product.handle),
  );
  return {...deferredData, ...criticalData, reviewRating};
}

/**
 * The average of the reviews shown on this page — this product's own and the
 * shop's — so the stars by the title always match the reviews further down.
 * None: no stars.
 */
function ratingFromReviews(reviews: Array<{rating: number}>) {
  const rated = reviews.filter((review) => review.rating > 0);
  if (!rated.length) return null;
  const average =
    rated.reduce((sum, review) => sum + review.rating, 0) / rated.length;
  return {value: Math.round(average * 10) / 10, count: rated.length};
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

  redirectIfHandleIsLocalized(request, {handle, data: product});

  return {product};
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
        !item.availableForSale
      ) {
        continue;
      }
      seen.add(item.id);
      merged.push(item);
      if (merged.length >= MAX_RECOMMENDATIONS) break;
    }

    return merged;
  });

  /*
   * The "join the community" showcase closing the page. It is deliberately
   * restricted to the drops named in ~/lib/collections — an allowlist, so a
   * new collection created in Shopify does not silently appear here. Every
   * tile still comes from a real Shopify collection, so none of them 404.
   */
  const showcaseCollections = context.storefront
    .query(SHOWCASE_COLLECTIONS_QUERY, {variables: {first: 50}})
    .then((data) =>
      withoutAutoCollections(data?.collections?.nodes ?? []).filter(
        (collection) => collection.image,
      ),
    )
    .catch((error: Error) => {
      console.error(error);
      return [];
    });

  /*
   * The pieces the customer can choose from as the second half of the pair.
   *
   * Was a single hardcoded search for "casquette" — which made the offer look
   * like a cap promotion when it has never been one: the Shopify discount
   * applies to any second item. Now it offers a real choice, drawn from the
   * catalogue, and the customer picks.
   */
  const pairChoices = context.storefront
    .query(PAIR_CHOICES_QUERY, {variables: {first: 12}})
    .then((data) =>
      (data?.products?.nodes ?? [])
        .filter(
          (node) =>
            // Never offer the product the customer is already looking at,
            // never offer something that can't be bought, and never offer a
            // product that's pre-order only (see app/lib/preorder.ts) — this
            // pair-add goes through the same cart action a direct add-to-cart
            // would, so it's the same purchase, just one page removed.
            node.handle !== handle &&
            !isPreorderHandle(node.handle) &&
            node.availableForSale &&
            node.variants?.nodes?.some((variant) => variant.availableForSale),
        )
        .map((node) => ({
          id: node.id,
          title: node.title,
          handle: node.handle,
          featuredImage: node.featuredImage,
          variants: node.variants.nodes.map((variant) => ({
            id: variant.id,
            size: sizeLabel(variant),
            availableForSale: variant.availableForSale,
            price: variant.price,
          })),
        }))
        .slice(0, MAX_PAIR_CHOICES),
    )
    .catch((error: Error) => {
      console.error(error);
      return [];
    });

  // Real reviews only: this product's, then the shop's (app/lib/reviews.ts).
  const reviews = loadReviews(context.storefront)
    .then((all) => reviewsForProduct(all, handle))
    .catch((error: Error) => {
      console.error(error);
      return [];
    });

  return {recommended, showcaseCollections, pairChoices, reviews};
}

/** A variant's size, as printed on the piece (S, M, L…); else its title. */
function sizeLabel(variant: {
  title?: string;
  selectedOptions?: Array<{name: string; value: string}>;
}): string {
  const size = (variant.selectedOptions ?? []).find((option) =>
    /^(size|taille|pointure)$/i.test(option.name.trim()),
  );
  return size?.value ?? variant.title ?? '';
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
  const {
    product,
    recommended,
    showcaseCollections,
    pairChoices,
    reviews,
    reviewRating,
  } = useLoaderData<typeof loader>();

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
  // Cut, sizes, material, details and care written from this product's own
  // data (description, options, metafields) — app/lib/productDetails.ts.
  const details = buildProductDetails(
    {
      title,
      handle: product.handle,
      description,
      productType: product.productType,
      options: product.options,
      fit: product.fitNote,
      composition: product.composition,
      madeIn: product.madeIn,
      care: product.careNote,
    },
    locale,
  );

  const galleryImages = product.images.nodes.length
    ? product.images.nodes
    : selectedVariant?.image
      ? [selectedVariant.image]
      : [];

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
  }));

  return (
    <div className="pdp rpdp">
      {/* Gallery + buy box only. A sticky element is clamped to its grid
          CONTAINER's box (not to its own grid area), so every section that
          comes after the gallery must stay OUTSIDE this wrapper — otherwise
          the sticky panel can travel down over them. */}
      <Breadcrumbs current={title} />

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
            available={available}
            quantityAvailable={selectedVariant?.quantityAvailable ?? null}
            productId={product.id}
            shortDescription={shortenDescription(description ?? '')}
            variantId={selectedVariant?.id}
            preorder={preorder}
            // Only a real review app's score (Shopify metafields): no
            // review app, no stars.
            rating={
              parseRating(product.rating, product.ratingCount) ?? reviewRating
            }
          />

          {/* A Zip 07 or a Jogging 07: the set it belongs to. */}
          {(() => {
            const set = SETS.find(
              (item) =>
                item.jacket === product.handle ||
                item.sweats === product.handle,
            );
            return set ? (
              <Link
                to={`/sets/${set.slug}`}
                prefetch="intent"
                className="hs-set-link"
              >
                <span>
                  <strong>{t('sets.completeTitle', {color: set.color})}</strong>
                  <span>{t('sets.completeText')}</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : null;
          })()}

          {/* The "take two" box, on every product — the pack is sold on the
              homepage and /pack, never here. Skipped during pre-order: it
              exists to add a product to the cart, which is exactly what is
              not allowed yet. */}
          {/* Hidden until Hustle Studio has the offer's code in Shopify
              (app/lib/reda/offers.ts). */}
          {!preorder && OFFER_ENABLED && (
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
                    choices={choices}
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

            <ProductDetailsList details={details} />

            <section className="pdp__section">
              <h2 className="pdp__section-title">{t('product.faqTitle')}</h2>
              <div className="pdp__accordions">
                {getProductFaq(t, description ?? '', details, locale).map(
                  (item) => (
                    <Accordion key={item.question} title={item.question}>
                      <p>{item.answer}</p>
                    </Accordion>
                  ),
                )}
              </div>
            </section>
          </div>
        </aside>
      </div>

      <Suspense fallback={null}>
        <Await resolve={recommended}>
          {(items) =>
            items.length ? <RelatedProductsRail items={items} /> : null
          }
        </Await>
      </Suspense>

      <VisionSection />

      <div className="pdp__reviews">
        <Suspense fallback={null}>
          <Await resolve={reviews}>
            {(items) => (
              <ReviewCarousel
                heading={t('reviews.carouselTitle')}
                subheading={t('reviews.carouselSubtitle')}
                reviews={items}
                summarySlot={
                  items.length ? (
                    <TrustBanner
                      rating={
                        items.reduce((sum, review) => sum + review.rating, 0) /
                        items.length
                      }
                      reviewCount={items.length}
                    />
                  ) : undefined
                }
              />
            )}
          </Await>
        </Suspense>
      </div>

      {/* "Need help?": the same questions and answers as on the homepage. */}
      <HelpFaq />

      {/* Closing the page: full-bleed collection tiles. */}
      <Suspense fallback={null}>
        <Await resolve={showcaseCollections}>
          {(collections) => (
            <CollectionShowcase
              collections={collections}
              heading={t('product.collectionsTitle')}
            />
          )}
        </Await>
      </Suspense>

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
    productType
    # Optional product facts the shop can fill (Admin → product →
    # Metafields, namespace "custom"); shown as written, over anything the
    # description suggests — see app/lib/productDetails.ts.
    fitNote: metafield(namespace: "custom", key: "fit") {
      value
    }
    composition: metafield(namespace: "custom", key: "composition") {
      value
    }
    madeIn: metafield(namespace: "custom", key: "made_in") {
      value
    }
    careNote: metafield(namespace: "custom", key: "care") {
      value
    }
    # Publication date, kept from the Reda Studio page.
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
    # Publication date, kept from the Reda Studio page.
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

const PAIR_CHOICES_QUERY = `#graphql
  query PdpPairChoices(
    $first: Int
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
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
            title
            availableForSale
            selectedOptions {
              name
              value
            }
            price {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
` as const;

/** Collections for the showcase tiles that close the product page. */
const SHOWCASE_COLLECTIONS_QUERY = `#graphql
  query PdpShowcaseCollections(
    $first: Int
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collections(first: $first, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        id
        title
        handle
        image {
          id
          url
          altText
          width
          height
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
