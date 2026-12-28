import type {
  ApplyTo,
  Collection,
  PickerKind,
  Product,
  PricingRule,
} from "../types";

type Props = {
  draft: PricingRule;
  products: Product[];
  collections: Collection[];
  onApplyToChange: (applyTo: ApplyTo) => void;
  onOpenPicker: (kind: PickerKind) => void;
};

const applyOptions: Array<[ApplyTo, string]> = [
  ["all", "All products"],
  ["products", "Specific products"],
  ["collections", "Product collections"],
  ["tags", "Product tags"],
];

export function ApplyToProducts({
  draft,
  products,
  collections,
  onApplyToChange,
  onOpenPicker,
}: Props) {
  const pickerKind: PickerKind | null =
    draft.applyTo === "all" ? null : draft.applyTo;
  const selectedTitles =
    draft.applyTo === "products"
      ? draft.productIds.map(
          (id) => products.find((product) => product.id === id)?.title ?? id,
        )
      : draft.applyTo === "collections"
        ? draft.collectionIds.map(
            (id) =>
              collections.find((collection) => collection.id === id)?.title ??
              id,
          )
        : draft.tags;

  return (
    <s-section heading="Apply to products">
      <div className="pricing-rule-radio-group">
        {applyOptions.map(([value, label]) => (
          <label className="pricing-rule-radio-option" key={value}>
            <input
              type="radio"
              name="applyTo"
              value={value}
              checked={draft.applyTo === value}
              onChange={() => onApplyToChange(value)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {pickerKind && (
        <div className="pricing-rule-selection-field">
          <s-button
            variant="secondary"
            onClick={() => onOpenPicker(pickerKind)}
          >
            Search and select {pickerKind}
          </s-button>
          <div className="pricing-rule-chips">
            {selectedTitles.map((title) => (
              <span className="pricing-rule-chip" key={title}>
                {title}
              </span>
            ))}
          </div>
        </div>
      )}
    </s-section>
  );
}
