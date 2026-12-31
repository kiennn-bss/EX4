import { formatMoney } from "../rule-utils";
import type { PricingRule } from "../types";

type Props = {
  rules: PricingRule[];
  currencyCode: string;
};

function getApplyToLabel(rule: PricingRule) {
  switch (rule.applyTo) {
    case "all":
      return "All products";
    case "products":
      return `Specific products (${rule.productIds.length})`;
    case "collections":
      return `Collections (${rule.collectionIds.length})`;
    case "tags":
      return `Tags (${rule.tags.length})`;
    case null:
      return "Not selected";
  }
}

function getPriceLabel(rule: PricingRule, currencyCode: string) {
  if (rule.priceMode === null || rule.amount === null) return "Not set";

  if (rule.priceMode === "percentage") return `${rule.amount}% discount`;
  if (rule.priceMode === "amount") {
    return `${formatMoney(rule.amount, currencyCode)} discount`;
  }
  return `Fixed at ${formatMoney(rule.amount, currencyCode)}`;
}

export function SavedPricingRules({ rules, currencyCode }: Props) {
  if (!rules.length) return null;

  return (
    <s-section heading="Saved pricing rules">
      <s-table variant="auto">
        <s-table-header-row>
          <s-table-header listSlot="primary">Name</s-table-header>
          <s-table-header listSlot="secondary">Applies to</s-table-header>
          <s-table-header listSlot="inline">Pricing</s-table-header>
          <s-table-header listSlot="inline">Priority</s-table-header>
          <s-table-header listSlot="inline">Status</s-table-header>
        </s-table-header-row>
        <s-table-body>
          {rules.map((rule) => (
            <s-table-row key={rule.id}>
              <s-table-cell>{rule.name}</s-table-cell>
              <s-table-cell>{getApplyToLabel(rule)}</s-table-cell>
              <s-table-cell>{getPriceLabel(rule, currencyCode)}</s-table-cell>
              <s-table-cell>{rule.priority}</s-table-cell>
              <s-table-cell>
                {rule.enabled ? "Enabled" : "Disabled"}
              </s-table-cell>
            </s-table-row>
          ))}
        </s-table-body>
      </s-table>
    </s-section>
  );
}
