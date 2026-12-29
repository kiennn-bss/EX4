import type { Product, PricingRule } from "../types";
import { getPreviewPrice } from "../rule-utils";

type Props = {
  products: Product[];
  summary: string;
  isLoadingCollections: boolean;
  formatMoney: (amount: number) => string;
  rule: PricingRule;
};

export function ProductPricingDetails({
  products,
  summary,
  isLoadingCollections,
  formatMoney,
  rule,
}: Props) {
  const priceHeading =
    rule.amount === null
      ? "Current product price"
      : rule.priceMode === "fixed"
        ? "Fixed product price"
        : rule.priceMode === "amount"
          ? "Price after fixed discount"
          : "Price after percentage discount";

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
            <s-table-header listSlot="secondary">
              {priceHeading}
            </s-table-header>
          </s-table-header-row>
          <s-table-body>
            {products.map((product) => (
              <s-table-row key={product.id}>
                <s-table-cell>{product.title}</s-table-cell>
                <s-table-cell>
                  {formatMoney(getPreviewPrice(product.price, rule))}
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
