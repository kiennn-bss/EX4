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

function isPriceMode(value: string | undefined): value is PriceMode {
  return priceOptions.some(([option]) => option === value);
}

export function CustomPrices({ draft, currencyCode, onChange }: Props) {
  return (
    <s-section heading="Custom prices">
      <s-choice-list
        label="Pricing method"
        name="priceMode"
        values={[draft.priceMode]}
        onChange={(event) => {
          const value = event.currentTarget.values[0];
          if (isPriceMode(value)) onChange({ priceMode: value });
        }}
      >
        {priceOptions.map(([value, label]) => (
          <s-choice key={value} value={value}>
            {label}
          </s-choice>
        ))}
      </s-choice-list>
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
