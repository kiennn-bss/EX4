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
import type {
  ApplyTo,
  Collection,
  Product,
} from "../features/pricing-rules/types";
import { usePricingRuleSelection } from "../features/pricing-rules/hooks/usePricingRuleSelection";
import { usePricingRuleStorage } from "../features/pricing-rules/hooks/usePricingRuleStorage";
import { formatMoney } from "../features/pricing-rules/rule-utils";
import styles from "../styles/pricing-rules.module.css";

// Loader tải thông tin shop; action lấy mới dữ liệu theo phạm vi đang chọn.
export const loader = loadPricingRuleData;
export const action = loadCollectionProductsAction;

// Route chính của trang Pricing rules: điều phối dữ liệu, trạng thái form,
// các component con, tính preview và lưu rule trong trình duyệt.
export default function PricingRulesPage() {
  const { shop, currencyCode } = useLoaderData<typeof loader>();
  const scopeFetcher = useFetcher<typeof action>();
  const editor = usePricingRuleStorage(shop);

  function loadScopeData(applyTo: ApplyTo) {
    const formData = new FormData();
    formData.set("intent", "apply-to-scope");
    formData.set("applyTo", applyTo);
    scopeFetcher.submit(formData, { method: "post" });
  }

  function loadCollectionProducts(collectionIds: string[]) {
    if (!collectionIds.length) return;
    const formData = new FormData();
    formData.set("intent", "collection-products");
    formData.set("collectionIds", JSON.stringify(collectionIds));
    scopeFetcher.submit(formData, { method: "post" });
  }

  const response = scopeFetcher.data;
  const responseMatchesScope = response?.applyTo === editor.draft.applyTo;
  const collectionResponseMatchesSelection =
    response?.intent === "collection-products" &&
    Array.isArray(response.collectionIds) &&
    editor.draft.applyTo === "collections" &&
    response.collectionIds.length === editor.draft.collectionIds.length &&
    response.collectionIds.every((id) => editor.draft.collectionIds.includes(id));

  let products: Product[] = [];
  let collections: Collection[] = [];
  let productsByCollection: Record<string, string[]> | undefined;

  if (responseMatchesScope && response?.intent === "apply-to-scope") {
    if (Array.isArray(response.products)) products = response.products;
    if (Array.isArray(response.collections)) collections = response.collections;
  } else if (
    collectionResponseMatchesSelection &&
    response?.intent === "collection-products"
  ) {
    if (Array.isArray(response.products)) products = response.products;
    if (response.productsByCollection) {
      productsByCollection = response.productsByCollection;
    }
  }

  const selection = usePricingRuleSelection({
    products,
    collections,
    draft: editor.draft,
    productsByCollection,
    updateDraft: editor.updateDraft,
    loadCollectionProducts,
  });
  const hasPreviewRule =
    Boolean(editor.draft.name.trim()) ||
    editor.draft.priority !== 0 ||
    editor.draft.applyTo !== null ||
    editor.draft.productIds.length > 0 ||
    editor.draft.collectionIds.length > 0 ||
    editor.draft.tags.length > 0 ||
    editor.draft.priceMode !== null ||
    editor.draft.amount !== null;
  const fixedPrice =
    editor.draft.amount !== null && Number.isFinite(editor.draft.amount)
      ? editor.draft.amount
      : null;

  return (
    <s-page heading="Pricing rules">
      <s-button
        slot="primary-action"
        variant="primary"
        onClick={editor.saveRule}
        disabled={!editor.storageReady}
      >
        Save rule
      </s-button>
      {editor.formError && (
        <p className={styles.error} role="alert">
          {editor.formError}
        </p>
      )}
      {editor.formSuccess && (
        <p className={styles.success} role="status">
          {editor.formSuccess}
        </p>
      )}
      <div className={styles.layout}>
        <main className={styles.editor}>
          {/* Các form con chỉ phát thay đổi lên route; route là nơi giữ draft chung. */}
          <GeneralInformation
            draft={editor.draft}
            onChange={editor.updateDraft}
          />
          <ApplyToProducts
            draft={editor.draft}
            products={products}
            collections={collections}
            currencyCode={currencyCode}
            isLoading={scopeFetcher.state !== "idle"}
            onApplyToChange={(applyTo) => {
              editor.updateDraft({ applyTo });
              loadScopeData(applyTo);
            }}
            onOpenPicker={selection.beginPicking}
          />
          <CustomPrices
            draft={editor.draft}
            currencyCode={currencyCode}
            onChange={editor.updateDraft}
          />
        </main>
        <aside className={styles.preview}>
          {/* Hiển thị giá cố định hoặc giá gốc khi chưa nhập giá; không cập nhật Shopify. */}
          <ProductPricingDetails
            rule={editor.draft}
            products={
              hasPreviewRule ? selection.matchingProducts : []
            }
            summary={
              hasPreviewRule
                ? `${selection.matchingProducts.length} product${selection.matchingProducts.length === 1 ? "" : "s"} matched · ${
                    fixedPrice === null
                      ? "showing current product prices until a price is entered"
                      : editor.draft.priceMode === "fixed"
                        ? `fixed product price ${formatMoney(fixedPrice, currencyCode)}`
                        : editor.draft.priceMode === "amount"
                          ? `${formatMoney(fixedPrice, currencyCode)} off each product`
                          : `${fixedPrice}% off each product`
                  }`
                : "Enter rule details to preview."
            }
            isLoading={scopeFetcher.state !== "idle"}
            formatMoney={(amount) => formatMoney(amount, currencyCode)}
          />
        </aside>
      </div>
      <SavedPricingRules rules={editor.rules} currencyCode={currencyCode} />
      {/* Picker dùng chung cho products, collections và tags; không dùng Shopify Resource Picker. */}
      <SelectionPickerModal
        kind={selection.picker}
        items={selection.pickerItems}
        search={selection.pickerSearch}
        selectedIds={selection.pickerSelection}
        onSearch={selection.setPickerSearch}
        onToggle={selection.togglePickerSelection}
        onCancel={selection.closePicker}
        onConfirm={selection.confirmPicker}
      />
    </s-page>
  );
}

// Giữ các response header cần thiết cho embedded Shopify app.
export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
