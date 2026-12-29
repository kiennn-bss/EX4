import type {
  ApplyTo,
  Collection,
  PickerKind,
  Product,
  PricingRule,
} from "../types";
import { calculateFinalPrice, formatMoney } from "../rule-utils";

type Props = {
  draft: PricingRule;
  products: Product[];
  collections: Collection[];
  onApplyToChange: (applyTo: ApplyTo) => void;
  onOpenPicker: (kind: PickerKind) => void;
  currencyCode: string;
};

const applyOptions: Array<[ApplyTo, string]> = [
  ["all", "All products"],
  ["products", "Specific products"],
  ["collections", "Product collections"],
  ["tags", "Product tags"],
];

function isApplyTo(value: string | undefined): value is ApplyTo {
  return applyOptions.some(([option]) => option === value);
}

export function ApplyToProducts({
  draft,
  products,
  collections,
  onApplyToChange,
  onOpenPicker,
  currencyCode,
}: Props) {
  const pickerKind: PickerKind | null =
    draft.applyTo === "all" ? null : draft.applyTo;
  const selectedTitles =
    draft.applyTo === "products"
      ? draft.productIds.map((id) => {
          const product = products.find((item) => item.id === id);
          if (!product) return id;
          return `${product.title} — ${formatMoney(
            calculateFinalPrice(product.price, draft),
            currencyCode,
          )}`;
        })
      : draft.applyTo === "collections"
        ? draft.collectionIds.map(
            (id) =>
              collections.find((collection) => collection.id === id)?.title ??
              id,
          )
        : draft.tags;

  return (
    <s-section heading="Apply to products">
      <s-choice-list
        label="Apply discount to"
        name="applyTo"
        values={[draft.applyTo]}
        onChange={(event) => {
          const value = event.currentTarget.values[0];
          if (isApplyTo(value)) onApplyToChange(value);
        }}
      >
        {applyOptions.map(([value, label]) => (
          <s-choice key={value} value={value}>
            {label}
          </s-choice>
        ))}
      </s-choice-list>
      {pickerKind && (
        <div className="pricing-rule-selection-field">
          <s-button
            variant="secondary"
            onClick={() => onOpenPicker(pickerKind)}
          >
            Choose {pickerKind}
          </s-button>
          <s-text>
            {selectedTitles.length
              ? `${selectedTitles.length} selected: ${selectedTitles.slice(0, 3).join(", ")}${selectedTitles.length > 3 ? `, and ${selectedTitles.length - 3} more` : ""}`
              : `No ${pickerKind} selected`}
          </s-text>
        </div>
      )}
    </s-section>
  );
}
