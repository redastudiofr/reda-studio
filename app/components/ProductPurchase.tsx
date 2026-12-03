import {useState} from 'react';
import type {MappedProductOptions} from '@shopify/hydrogen';
import type {MoneyV2} from '@shopify/hydrogen/storefront-api-types';
import {ProductPrice} from '~/components/ProductPrice';
import {ProductForm} from '~/components/ProductForm';
import {AddToCartButton} from '~/components/AddToCartButton';
import {BuyNowButton} from '~/components/BuyNowButton';
import {QuantitySelector} from '~/components/QuantitySelector';
import {
  ProductSizeGuide,
  type SizeEntry,
  type SizeGuideProduct,
} from '~/components/ProductSizeGuide';
import {PreorderForm} from '~/components/PreorderForm';
import {StarRating} from '~/components/StarRating';
import {useAside} from '~/components/Aside';
import type {ProductRating} from '~/lib/rating';
import {useT} from '~/lib/i18n';
import {stockState} from '~/lib/stock';
import {TierNote} from '~/components/TierNote';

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
  sizeGuideProduct,
  available,
  quantityAvailable,
  productId,
  shortDescription,
  variantId,
  rating,
  preorder = false,
  handle = '',
  sizeLabel = '',
}: {
  title: string;
  price?: MoneyV2;
  compareAtPrice?: MoneyV2 | null;
  productOptions: MappedProductOptions[];
  sizes: SizeEntry[];
  /** What the size guide reads the garment's type and cut from. */
  sizeGuideProduct: SizeGuideProduct;
  available: boolean;
  quantityAvailable: number | null;
  /** Stable seed for the availability line — see app/lib/stock.ts. */
  productId: string;
  shortDescription: string;
  variantId?: string;
  rating?: ProductRating | null;
  // The pre-order-only products (app/lib/preorder.ts) — every other
  // product renders exactly as before, this prop simply defaults to false.
  preorder?: boolean;
  /** Product handle, sent with a pre-order sign-up. */
  handle?: string;
  /** The size currently picked, e.g. "M", sent with a pre-order sign-up. */
  sizeLabel?: string;
}) {
  const {open: openAside} = useAside();
  const [quantity, setQuantity] = useState(1);
  const t = useT();

  const priceAmount = Number(price?.amount ?? 0);
  const compareAmount = Number(compareAtPrice?.amount ?? 0);
  const discountPct =
    compareAmount > priceAmount && compareAmount > 0
      ? Math.round((1 - priceAmount / compareAmount) * 100)
      : 0;

  const state = stockState({available, quantityAvailable, seed: productId});
  // Plus de « plus que N en stock » : retiré à la demande du propriétaire,
  // un stock bas s'affiche simplement « en stock ».
  const stock =
    state.kind === 'out'
      ? {className: 'buybox__stock--out', label: t('product.soldOut')}
      : {className: 'buybox__stock--in', label: t('product.inStock')};

  const lines = variantId ? [{merchandiseId: variantId, quantity}] : [];

  return (
    <div className="buybox">
      {/* Rating line above the title — only when the shop publishes real
          review metafields, never a placeholder score. */}
      {rating && (
        <div className="rating-summary">
          <StarRating rating={rating.value} size={18} />
          <span className="rating-summary__text">
            {t('product.ratedOutOf', {value: rating.value.toString()})}
          </span>
        </div>
      )}

      <h1 className="buybox__title">{title}</h1>

      <div className="buybox__price">
        <ProductPrice price={price} compareAtPrice={compareAtPrice} />
        {discountPct > 0 && <span className="buybox__discount">−{discountPct}%</span>}
      </div>

      {/* L'offre par paliers, dite une fois sous le prix — voir TierNote. */}
      <TierNote />

      <p className="buybox__tax">
        {t('product.taxIncluded')}{' '}
        <a href="/legal/shipping">{t('product.shipping')}</a>{' '}
        {t('product.calculatedAtCheckout')}
      </p>

      {shortDescription && <p className="buybox__blurb">{shortDescription}</p>}

      {preorder ? (
        // No stock badge or quantity selector — nothing is bought yet, only
        // interest registered. The size picker stays, so the owner learns
        // which size each person wants. See app/components/PreorderForm.tsx.
        <>
          <ProductForm productOptions={productOptions} preorder />
          <ProductSizeGuide sizes={sizes} product={sizeGuideProduct} />
          <div className="buybox__actions">
            <PreorderForm
              productTitle={title}
              handle={handle}
              sizeLabel={sizeLabel}
            />
          </div>
        </>
      ) : (
        <>
          <div className={`buybox__stock ${stock.className}`}>
            <span className="buybox__stock-dot" />
            {stock.label}
          </div>

          <ProductForm productOptions={productOptions} />

          <ProductSizeGuide sizes={sizes} product={sizeGuideProduct} />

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

      <ul className="buybox__perks">
        <li>{t('product.perk.delivery')}</li>
        <li>{t('product.perk.returns')}</li>
        <li>{t('product.perk.payment')}</li>
      </ul>
    </div>
  );
}
