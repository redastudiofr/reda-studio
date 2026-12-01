import {Money} from '@shopify/hydrogen';
import type {MoneyV2} from '@shopify/hydrogen/storefront-api-types';
import {useT} from '~/lib/i18n';

export function ProductPrice({
  price,
  compareAtPrice,
}: {
  price?: MoneyV2;
  compareAtPrice?: MoneyV2 | null;
}) {
  const t = useT();
  // Un « prix d'avant » n'est barré que s'il est plus élevé : Shopify en
  // accepte un plus bas (22,12 € sur un t-shirt à 29,90 €), qui se lirait
  // comme une fausse promotion.
  const onSale =
    compareAtPrice &&
    price &&
    Number(compareAtPrice.amount) > Number(price.amount);
  return (
    <div aria-label={t('product.price')} className="product-price" role="group">
      {onSale ? (
        <div className="product-price-on-sale">
          {price ? <Money data={price} /> : null}
          <s>
            <Money data={compareAtPrice} />
          </s>
        </div>
      ) : price ? (
        <Money data={price} />
      ) : (
        <span>&nbsp;</span>
      )}
    </div>
  );
}
