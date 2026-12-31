import { useEffect, useRef, useState } from "react";
import { getCurrencySymbol, getEventValue } from "../rule-utils";
import type { PriceMode, PricingRule } from "../types";

type Props = {
  draft: PricingRule;
  currencyCode: string;
  onChange: (update: Partial<PricingRule>) => void;
};

const priceOptions: Array<[PriceMode, string]> = [
  ["fixed", "Apply a fixed price to selected products"],
  ["amount", "Decrease a fixed amount from original prices"],
  ["percentage", "Decrease original prices by a percentage"],
];

function isPriceMode(value: string | undefined): value is PriceMode {
  return priceOptions.some(([option]) => option === value);
}

export function CustomPrices({ draft, currencyCode, onChange }: Props) {
  const [amountError, setAmountError] = useState("");
  const lastValidAmount = useRef(
    draft.amount === null ? "" : String(draft.amount),
  );

  useEffect(() => {
    lastValidAmount.current =
      draft.amount === null ? "" : String(draft.amount);
  }, [draft.amount, draft.priceMode]);

  return (
    <s-section heading="Product price">
      <s-choice-list
        label="Pricing method"
        name="priceMode"
        values={draft.priceMode ? [draft.priceMode] : []}
        onChange={(event) => {
          const value = event.currentTarget.values[0];
          if (isPriceMode(value)) {
            setAmountError("");
            lastValidAmount.current = "";
            onChange({ priceMode: value, amount: null });
          }
        }}
      >
        {priceOptions.map(([value, label]) => (
          <s-choice key={value} value={value}>
            {label}
          </s-choice>
        ))}
      </s-choice-list>
      {draft.priceMode && (
        <s-number-field
          label={
            draft.priceMode === "percentage"
              ? "Discount percentage"
              : draft.priceMode === "amount"
                ? "Discount amount"
                : "Fixed product price"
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
          value={draft.amount === null ? "" : String(draft.amount)}
          onInput={(event) => {
            const value = getEventValue(event).trim();
            const field =
              event.currentTarget as HTMLElementTagNameMap["s-number-field"];
            if (value === "") {
              lastValidAmount.current = "";
              setAmountError("");
              onChange({ amount: null });
              return;
            }

            const amount = Number(value);
            const exceedsPercentageLimit =
              draft.priceMode === "percentage" && amount > 100;
            if (
              !Number.isFinite(amount) ||
              amount < 0 ||
              exceedsPercentageLimit
            ) {
              setAmountError(
                draft.priceMode === "percentage"
                  ? "Percentage must be between 0 and 100."
                  : "Price and discount amount cannot be negative.",
              );
              field.value = lastValidAmount.current;
              return;
            }

            lastValidAmount.current = value;
            setAmountError("");
            onChange({ amount });
          }}
        />
      )}
      {amountError && (
        <p className="pricing-rule-field-error" role="alert">
          {amountError}
        </p>
      )}
    </s-section>
  );
}
