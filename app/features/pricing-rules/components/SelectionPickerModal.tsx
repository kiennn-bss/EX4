import { getEventValue } from "../rule-utils";
import type { PickerItem, PickerKind } from "../types";

type Props = {
  kind: PickerKind | null;
  items: PickerItem[];
  search: string;
  selectedIds: string[];
  onSearch: (value: string) => void;
  onToggle: (id: string, selected: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SelectionPickerModal({
  kind,
  items,
  search,
  selectedIds,
  onSearch,
  onToggle,
  onCancel,
  onConfirm,
}: Props) {
  if (!kind) return null;

  const visibleItems = items.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="pricing-rule-modal-backdrop" role="presentation">
      <section
        className="pricing-rule-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="picker-heading"
      >
        <header className="pricing-rule-modal-header">
          <h2 id="picker-heading">
            Select {kind === "products" ? "products" : kind}
          </h2>
          <button
            type="button"
            aria-label="Close"
            className="pricing-rule-close-button"
            onClick={onCancel}
          >
            ×
          </button>
        </header>
        <div className="pricing-rule-modal-search">
          <s-text-field
            label={`Search ${kind}`}
            labelAccessibilityVisibility="exclusive"
            value={search}
            onInput={(event) => onSearch(getEventValue(event))}
          />
          <p>{selectedIds.length} selected</p>
        </div>
        <div className="pricing-rule-picker-list">
          {visibleItems.map((item) => (
            <label className="pricing-rule-picker-item" key={item.id}>
              <input
                type="checkbox"
                checked={selectedIds.includes(item.id)}
                onChange={(event) =>
                  onToggle(item.id, event.currentTarget.checked)
                }
              />
              {item.imageUrl ? (
                <img src={item.imageUrl} alt="" />
              ) : (
                <span
                  className="pricing-rule-image-placeholder"
                  aria-hidden="true"
                />
              )}
              <span>{item.title}</span>
            </label>
          ))}
          {visibleItems.length === 0 && (
            <p className="pricing-rule-empty-state">No matches found.</p>
          )}
        </div>
        <footer className="pricing-rule-modal-footer">
          <s-button variant="tertiary" onClick={onCancel}>
            Cancel
          </s-button>
          <s-button variant="primary" onClick={onConfirm}>
            Select
          </s-button>
        </footer>
      </section>
    </div>
  );
}
