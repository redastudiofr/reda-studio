import {useState} from 'react';
import type {MappedProductOptions} from '@shopify/hydrogen';
import type {MoneyV2} from '@shopify/hydrogen/storefront-api-types';
import {ProductPrice} from '~/components/reda/ProductPrice';
import {ProductForm} from '~/components/ProductForm';
import {AddToCartButton} from '~/components/reda/AddToCartButton';
import {BuyNowButton} from '~/components/reda/BuyNowButton';
import {QuantitySelector} from '~/components/QuantitySelector';
import {
  ProductSizeGuide,
  type SizeEntry,
} from '~/components/reda/ProductSizeGuide';
import {PreorderForm} from '~/components/reda/PreorderForm';
import {useAside} from '~/components/Aside';
import type {ProductRating} from '~/lib/reda/rating';
import {useI18n, useT} from '~/lib/i18n';
import {stockState} from '~/lib/reda/stock';
import {TierNote} from '~/components/reda/TierNote';
import {LEGAL} from '~/config/legal';

/**
 * The buy box: everything the customer needs to pick a variant and add it to
 * the cart, in the order the brief specifies — title, price, short blurb,
 * variants, size guide, quantity, add to cart, then delivery/returns.
 *
 * Long-form content (full description, characteristics, FAQ) deliberately
 * lives in full-width sections below the gallery instead of in here: keeping
 * this panel shorter than the viewport is what lets it be sticky on desktop
 * without trapping its own lower half off-screen.
 */
export function ProductPurchase({
  title,
  price,
  compareAtPrice,
  productOptions,
  sizes,
  available,
  quantityAvailable,
  productId,
  shortDescription,
  variantId,
  rating,
  preorder = false,
}: {
  title: string;
  price?: MoneyV2;
  compareAtPrice?: MoneyV2 | null;
  productOptions: MappedProductOptions[];
  sizes: SizeEntry[];
  available: boolean;
  quantityAvailable: number | null;
  /** Stable seed for the availability line — see app/lib/stock.ts. */
  productId: string;
  shortDescription: string;
  variantId?: string;
  rating?: ProductRating | null;
  // Scoped to exactly one product (app/lib/preorder.ts) — every other
  // product renders exactly as before, this prop simply defaults to false.
  preorder?: boolean;
}) {
  const {open: openAside} = useAside();
  const [quantity, setQuantity] = useState(1);
  const t = useT();
  const {locale} = useI18n();

  const priceAmount = Number(price?.amount ?? 0);
  const compareAmount = Number(compareAtPrice?.amount ?? 0);
  const discountPct =
    compareAmount > priceAmount && compareAmount > 0
      ? Math.round((1 - priceAmount / compareAmount) * 100)
      : 0;

  const state = stockState({available, quantityAvailable, seed: productId});
  const stock =
    state.kind === 'out'
      ? {className: 'buybox__stock--out', label: t('product.soldOut')}
      : state.kind === 'low'
        ? {
            className: 'buybox__stock--low',
            label: t('product.lowStock', {count: state.count}),
          }
        : {className: 'buybox__stock--in', label: t('product.inStock')};

  const lines = variantId ? [{merchandiseId: variantId, quantity}] : [];

  return (
    <div className="buybox">
      <div className="buybox__head">
        <h1 className="buybox__title">{title}</h1>
        <div className="buybox__head-price">
          <div className="buybox__price">
            <ProductPrice price={price} compareAtPrice={compareAtPrice} />
            {discountPct > 0 && (
              <span className="buybox__discount">−{discountPct}%</span>
            )}
          </div>
          <p className="buybox__vat">{t('product.inclVat')}</p>
        </div>
      </div>

      {/* L'offre par paliers, dite une fois sous le prix — voir TierNote. */}
      <TierNote />

      {shortDescription && <p className="buybox__blurb">{shortDescription}</p>}

      {preorder ? (
        // No stock badge, size picker or quantity selector — there is
        // nothing to pick yet, only interest to register. See
        // app/components/PreorderForm.tsx and app/lib/preorder.ts.
        <div className="buybox__actions">
          <PreorderForm productTitle={title} />
        </div>
      ) : (
        <>
          <div className="buybox__sizes">
            <ProductForm productOptions={productOptions} />
            <ProductSizeGuide sizes={sizes} />
          </div>

          <TrustList />

          <ul className="buybox__signals">
            <li className={`buybox__stock ${stock.className}`}>
              <span className="buybox__stock-dot" />
              {stock.label}
            </li>
            {available && (
              <li className="buybox__ship">
                <span className="buybox__stock-dot" />
                {t('product.shipsWithin', {
                  time: LEGAL.shipping.preparation[locale],
                })}
              </li>
            )}
          </ul>

          <QuantitySelector
            value={quantity}
            onChange={setQuantity}
            max={quantityAvailable}
            disabled={!available}
          />

          <div className="buybox__actions">
            <AddToCartButton
              className="btn btn--full btn--outline"
              disabled={!available}
              onClick={() => openAside('cart')}
              lines={lines}
            >
              {available ? t('product.addToCart') : t('product.soldOut')}
            </AddToCartButton>
            <BuyNowButton disabled={!available} lines={lines}>
              {t('product.buyNow')}
            </BuyNowButton>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Three reassurances under the sizes: Shopify's secure checkout, the 48-hour
 * tracked delivery to France and the exchanges the policy allows — the same
 * commitments as app/config/legal.ts.
 */
function TrustList() {
  const t = useT();
  const items = [
    {
      key: 'payment',
      icon: <path d="M6 10V7a6 6 0 0 1 12 0v3M5 10h14v11H5zM12 14v3" />,
    },
    {
      key: 'delivery',
      icon: (
        <path d="M2 6h12v10H2zM14 9h4l4 4v3h-8M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
      ),
    },
    {
      key: 'exchange',
      icon: <path d="M4 8h14l-3-3M20 16H6l3 3" />,
    },
  ] as const;
  return (
    <ul className="buybox__trust">
      {items.map((item) => (
        <li key={item.key}>
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {item.icon}
          </svg>
          <span>{t(`product.trust.${item.key}`)}</span>
        </li>
      ))}
    </ul>
  );
}
