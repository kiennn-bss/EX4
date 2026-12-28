import { useEffect, useMemo, useState } from "react";
import type { HeadersFunction } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import {
  ApplyToProducts,
  CustomPrices,
  GeneralInformation,
  ProductPricingDetails,
  SavedPricingRules,
  SelectionPickerModal,
} from "../features/pricing-rules/components";
import {
  loadCollectionProductsAction,
  loadPricingRuleData,
} from "../features/pricing-rules/shopify-data.server";
import {
  calculateFinalPrice,
  emptyDraft,
  formatMoney,
  getMatchingProducts,
  getStorageKey,
} from "../features/pricing-rules/rule-utils";
import type {
  PickerItem,
  PickerKind,
  PricingRule,
} from "../features/pricing-rules/types";
import styles from "../styles/pricing-rules.module.css";

// Shopify route handlers
export const loader = loadPricingRuleData;
export const action = loadCollectionProductsAction;

export default function PricingRulesPage() {
  const { shop, currencyCode, products, collections } =
    useLoaderData<typeof loader>();
  const collectionFetcher = useFetcher<typeof action>();

  // Draft editing and local storage
  const [draft, setDraft] = useState<PricingRule>(emptyDraft);
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [formError, setFormError] = useState("");
  const storageKey = getStorageKey(shop);

  useEffect(() => {
    try {
      const storedRules = window.localStorage.getItem(storageKey);
      if (storedRules) {
        const parsed = JSON.parse(storedRules) as PricingRule[];
        // Browser storage is only available after hydration.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (Array.isArray(parsed)) setRules(parsed);
      }
    } catch (error) {
      console.error("Could not read pricing rules from local storage.", error);
      setFormError("Could not read saved rules from this browser.");
    } finally {
      setStorageReady(true);
    }
  }, [storageKey]);

  // Product selection and preview data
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
  const productsByCollection = collectionFetcher.data?.productsByCollection;
  const matchingProducts = useMemo(
    () => getMatchingProducts(products, draft, productsByCollection),
    [draft, products, productsByCollection],
  );

  function loadCollectionProducts(collectionIds: string[]) {
    if (!collectionIds.length) return;
    const formData = new FormData();
    formData.set("intent", "collection-products");
    formData.set("collectionIds", JSON.stringify(collectionIds));
    collectionFetcher.submit(formData, { method: "post" });
  }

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

  function confirmPicker() {
    if (picker === "products") {
      setDraft((current) => ({ ...current, productIds: pickerSelection }));
    } else if (picker === "collections") {
      setDraft((current) => ({ ...current, collectionIds: pickerSelection }));
      loadCollectionProducts(pickerSelection);
    } else if (picker === "tags") {
      setDraft((current) => ({ ...current, tags: pickerSelection }));
    }
    setPicker(null);
  }

  // Rule validation and persistence
  function saveRule() {
    setFormError("");
    if (!draft.name.trim()) {
      setFormError("Rule name is required.");
      return;
    }
    if (
      !Number.isInteger(draft.priority) ||
      draft.priority < 0 ||
      draft.priority > 99
    ) {
      setFormError("Priority must be a whole number between 0 and 99.");
      return;
    }
    if (!Number.isFinite(draft.amount) || draft.amount < 0) {
      setFormError("Enter a valid amount greater than or equal to 0.");
      return;
    }
    if (draft.priceMode === "percentage" && draft.amount > 100) {
      setFormError("Percentage must be between 0 and 100.");
      return;
    }
    if (
      (draft.applyTo === "products" && !draft.productIds.length) ||
      (draft.applyTo === "collections" && !draft.collectionIds.length) ||
      (draft.applyTo === "tags" && !draft.tags.length)
    ) {
      setFormError("Select at least one product, collection, or tag.");
      return;
    }

    const updatedRule = { ...draft, id: draft.id || crypto.randomUUID() };
    const updatedRules = [
      updatedRule,
      ...rules.filter((rule) => rule.id !== updatedRule.id),
    ];
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(updatedRules));
      setRules(updatedRules);
      setDraft(emptyDraft());
    } catch (error) {
      console.error("Could not save pricing rules to local storage.", error);
      setFormError("Could not save this rule in your browser.");
    }
  }

  function deleteRule(ruleId: string) {
    const updatedRules = rules.filter((rule) => rule.id !== ruleId);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(updatedRules));
      setRules(updatedRules);
      if (draft.id === ruleId) setDraft(emptyDraft());
      setFormError("");
    } catch (error) {
      console.error("Could not update pricing rules in local storage.", error);
      setFormError("Could not delete this rule from your browser.");
    }
  }

  function selectRule(rule: PricingRule) {
    setDraft({ ...rule });
    setFormError("");
    loadCollectionProducts(rule.collectionIds);
  }

  return (
    <s-page heading="Pricing rules">
      <s-button
        slot="primary-action"
        variant="primary"
        onClick={saveRule}
        disabled={!storageReady}
      >
        Save rule
      </s-button>
      <div className={styles.layout}>
        <main className={styles.editor}>
          <GeneralInformation
            draft={draft}
            onChange={(update) =>
              setDraft((current) => ({ ...current, ...update }))
            }
          />
          <ApplyToProducts
            draft={draft}
            products={products}
            collections={collections}
            onApplyToChange={(applyTo) =>
              setDraft((current) => ({ ...current, applyTo }))
            }
            onOpenPicker={beginPicking}
          />
          <CustomPrices
            draft={draft}
            currencyCode={currencyCode}
            onChange={(update) =>
              setDraft((current) => ({ ...current, ...update }))
            }
          />
          {formError && (
            <p className={styles.error} role="alert">
              {formError}
            </p>
          )}
          <SavedPricingRules
            rules={rules}
            onSelect={selectRule}
            onDelete={deleteRule}
          />
        </main>
        <aside className={styles.preview}>
          <ProductPricingDetails
            products={matchingProducts}
            summary={`${matchingProducts.length} product${matchingProducts.length === 1 ? "" : "s"} matched · ${
              draft.priceMode === "fixed"
                ? `fixed price ${formatMoney(draft.amount || 0, currencyCode)}`
                : draft.priceMode === "amount"
                  ? `${formatMoney(draft.amount || 0, currencyCode)} off`
                  : `${draft.amount || 0}% off`
            }`}
            isLoadingCollections={
              draft.applyTo === "collections" &&
              draft.collectionIds.length > 0 &&
              collectionFetcher.state !== "idle"
            }
            formatMoney={(amount) => formatMoney(amount, currencyCode)}
            finalPrice={(price) => calculateFinalPrice(price, draft)}
          />
        </aside>
      </div>
      <SelectionPickerModal
        kind={picker}
        items={pickerItems}
        search={pickerSearch}
        selectedIds={pickerSelection}
        onSearch={setPickerSearch}
        onToggle={(id, selected) =>
          setPickerSelection((current) =>
            selected
              ? [...current, id]
              : current.filter((currentId) => currentId !== id),
          )
        }
        onCancel={() => setPicker(null)}
        onConfirm={confirmPicker}
      />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
