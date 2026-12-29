import { useMemo, useState } from "react";
import { getMatchingProducts } from "../rule-utils";
import type {
  Collection,
  PickerItem,
  PickerKind,
  PricingRule,
  Product,
} from "../types";

type Props = {
  products: Product[];
  collections: Collection[];
  draft: PricingRule;
  productsByCollection: Record<string, string[]> | undefined;
  updateDraft: (update: Partial<PricingRule>) => void;
  loadCollectionProducts: (collectionIds: string[]) => void;
};

// Quản lý picker, lựa chọn phạm vi áp dụng và danh sách sản phẩm preview.
export function usePricingRuleSelection({
  products,
  collections,
  draft,
  productsByCollection,
  updateDraft,
  loadCollectionProducts,
}: Props) {
  const [picker, setPicker] = useState<PickerKind | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerSelection, setPickerSelection] = useState<string[]>([]);

  const allTags = useMemo(
    () =>
      Array.from(new Set(products.flatMap((product) => product.tags))).sort(),
    [products],
  );
  const pickerItems = useMemo<PickerItem[]>(() => {
    if (picker === "products") {
      return products.map(({ id, title, imageUrl }) => ({
        id,
        title,
        imageUrl,
      }));
    }
    if (picker === "collections") {
      return collections.map(({ id, title, imageUrl }) => ({
        id,
        title,
        imageUrl,
      }));
    }
    if (picker === "tags") {
      return allTags.map((tag) => ({ id: tag, title: tag, imageUrl: null }));
    }
    return [];
  }, [allTags, collections, picker, products]);

  const matchingProducts = useMemo(
    () => getMatchingProducts(products, draft, productsByCollection),
    [draft, products, productsByCollection],
  );

  function beginPicking(kind: PickerKind) {
    setPicker(kind);
    setPickerSearch("");
    setPickerSelection(
      kind === "products"
        ? draft.productIds
        : kind === "collections"
          ? draft.collectionIds
          : draft.tags,
    );
  }

  function togglePickerSelection(id: string, selected: boolean) {
    setPickerSelection((current) =>
      selected
        ? [...current, id]
        : current.filter((currentId) => currentId !== id),
    );
  }

  function confirmPicker() {
    if (picker === "products") {
      updateDraft({ productIds: pickerSelection });
    } else if (picker === "collections") {
      updateDraft({ collectionIds: pickerSelection });
      loadCollectionProducts(pickerSelection);
    } else if (picker === "tags") {
      updateDraft({ tags: pickerSelection });
    }
  }

  return {
    picker,
    pickerSearch,
    pickerSelection,
    pickerItems,
    matchingProducts,
    beginPicking,
    setPickerSearch,
    togglePickerSelection,
    confirmPicker,
    closePicker: () => setPicker(null),
  };
}
