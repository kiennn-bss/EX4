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
      <div className="pricing-rule-preview-summary">
        <s-text>{summary}</s-text>
      </div>
      {isLoadingCollections && (
        <div className="pricing-rule-preview-summary">
          <s-text>Loading collection products…</s-text>
        </div>
      )}
      {products.length ? (
        <s-table variant="auto">
          <s-table-header-row>
            <s-table-header listSlot="primary">Product</s-table-header>
            <s-table-header listSlot="secondary">Final price</s-table-header>
          </s-table-header-row>
          <s-table-body>
            {products.map((product) => (
              <s-table-row key={product.id}>
                <s-table-cell>{product.title}</s-table-cell>
                <s-table-cell>
                  {formatMoney(finalPrice(product.price))}
                </s-table-cell>
              </s-table-row>
            ))}
          </s-table-body>
        </s-table>
      ) : (
        <div className="pricing-rule-empty-state">
          <s-text>No products match this rule.</s-text>
        </div>
      )}
    </s-section>
  );
}
