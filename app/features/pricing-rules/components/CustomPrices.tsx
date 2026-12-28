import { getCurrencySymbol, getEventValue } from "../rule-utils";
import type { PriceMode, PricingRule } from "../types";

type Props = {
  draft: PricingRule;
  currencyCode: string;
  onChange: (update: Partial<PricingRule>) => void;
};

const priceOptions: Array<[PriceMode, string]> = [
  ["fixed", "Apply a price to selected products"],
  ["amount", "Decrease a fixed amount from original prices"],
  ["percentage", "Decrease original prices by a percentage"],
];

export function CustomPrices({ draft, currencyCode, onChange }: Props) {
  return (
    <s-section heading="Custom prices">
      <div className="pricing-rule-radio-group">
        {priceOptions.map(([value, label]) => (
          <label className="pricing-rule-radio-option" key={value}>
            <input
              type="radio"
              name="priceMode"
              value={value}
              checked={draft.priceMode === value}
              onChange={() => onChange({ priceMode: value })}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <s-number-field
        label={
          draft.priceMode === "percentage"
            ? "Percentage"
            : draft.priceMode === "amount"
              ? "Discount amount"
              : "Price"
        }
        min={0}
        max={draft.priceMode === "percentage" ? 100 : undefined}
        step={0.01}
        prefix={
          draft.priceMode === "percentage"
            ? undefined
            : getCurrencySymbol(currencyCode)
        }
        suffix={draft.priceMode === "percentage" ? "%" : undefined}
        value={String(draft.amount)}
        onInput={(event) => {
          const value = getEventValue(event);
          onChange({ amount: value === "" ? Number.NaN : Number(value) });
        }}
      />
    </s-section>
  );
}
