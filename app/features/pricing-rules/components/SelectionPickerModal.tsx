import { useEffect, useRef } from "react";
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
  const modalRef = useRef<HTMLElementTagNameMap["s-modal"]>(null);

  useEffect(() => {
    modalRef.current?.showOverlay();
  }, [kind]);

  if (!kind) return null;

  const visibleItems = items.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  function closePicker() {
    modalRef.current?.hideOverlay();
  }

  function confirmPicker() {
    onConfirm();
    closePicker();
  }

  return (
    <s-modal
      ref={modalRef}
      id="pricing-rule-picker"
      heading={`Select ${kind}`}
      size="large"
      onAfterHide={onCancel}
    >
      <s-stack direction="block" gap="base">
        <s-search-field
          label={`Search ${kind}`}
          value={search}
          onInput={(event) => onSearch(getEventValue(event))}
        />
        <s-text>{selectedIds.length} selected</s-text>
        <div className="pricing-rule-picker-list">
          {visibleItems.map((item) => (
            <div className="pricing-rule-picker-item" key={item.id}>
              <s-checkbox
                label={item.title}
                checked={selectedIds.includes(item.id)}
                onChange={(event) =>
                  onToggle(item.id, event.currentTarget.checked)
                }
              />
              {item.imageUrl ? (
                <s-thumbnail src={item.imageUrl} alt="" size="small" />
              ) : null}
            </div>
          ))}
          {visibleItems.length === 0 && (
            <s-text>
              {items.length ? "No matches found." : `No ${kind} available.`}
            </s-text>
          )}
        </div>
      </s-stack>
      <s-button
        slot="secondary-actions"
        variant="secondary"
        onClick={closePicker}
      >
        Cancel
      </s-button>
      <s-button slot="primary-action" variant="primary" onClick={confirmPicker}>
        Select
      </s-button>
    </s-modal>
  );
}
