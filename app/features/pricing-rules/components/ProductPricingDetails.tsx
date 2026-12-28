import type { Product } from "../types";

type Props = {
  products: Product[];
  summary: string;
  isLoadingCollections: boolean;
  formatMoney: (amount: number) => string;
  finalPrice: (price: number) => number;
};

export function ProductPricingDetails({
  products,
  summary,
  isLoadingCollections,
  formatMoney,
  finalPrice,
}: Props) {
  return (
    <s-section heading="Product pricing details">
      <p className="pricing-rule-preview-summary">{summary}</p>
      {isLoadingCollections && (
        <p className="pricing-rule-preview-summary">
          Loading collection products…
        </p>
      )}
      <div className="pricing-rule-table-wrap">
        <table className="pricing-rule-product-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Final price</th>
            </tr>
          </thead>
          <tbody>
            {products.length ? (
              products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="pricing-rule-product-cell">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt="" />
                      ) : (
                        <span
                          className="pricing-rule-image-placeholder"
                          aria-hidden="true"
                        />
                      )}
                      <span>{product.title}</span>
                    </div>
                  </td>
                  <td className="pricing-rule-price">
                    {formatMoney(finalPrice(product.price))}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={2} className="pricing-rule-empty-state">
                  No products match this rule.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </s-section>
  );
}
