import type { HeadersFunction } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import {
  ApplyToProducts,
  CustomPrices,
  GeneralInformation,
  ProductPricingDetails,
  SelectionPickerModal,
} from "../features/pricing-rules/components";
import {
  loadCollectionProductsAction,
  loadPricingRuleData,
} from "../features/pricing-rules/shopify-data.server";
import { usePricingRuleSelection } from "../features/pricing-rules/hooks/usePricingRuleSelection";
import { usePricingRuleStorage } from "../features/pricing-rules/hooks/usePricingRuleStorage";
import { formatMoney } from "../features/pricing-rules/rule-utils";
import styles from "../styles/pricing-rules.module.css";

// Gắn các hàm phía server vào route:
// loader tải dữ liệu shop khi mở trang; action tải sản phẩm thuộc collection được chọn.
export const loader = loadPricingRuleData;
export const action = loadCollectionProductsAction;

// Route chính của trang Pricing rules: điều phối dữ liệu, trạng thái form,
// các component con, tính preview và lưu rule trong trình duyệt.
export default function PricingRulesPage() {
  const { shop, currencyCode, products, collections } =
    useLoaderData<typeof loader>();
  const collectionFetcher = useFetcher<typeof action>();
  const editor = usePricingRuleStorage(shop);

  // Gửi collection IDs lên action server; server dùng GraphQL lấy product IDs trong collection.
  function loadCollectionProducts(collectionIds: string[]) {
    if (!collectionIds.length) return;
    const formData = new FormData();
    formData.set("intent", "collection-products");
    formData.set("collectionIds", JSON.stringify(collectionIds));
    collectionFetcher.submit(formData, { method: "post" });
  }

  const selection = usePricingRuleSelection({
    products,
    collections,
    draft: editor.draft,
    productsByCollection: collectionFetcher.data?.productsByCollection,
    updateDraft: editor.updateDraft,
    loadCollectionProducts,
  });
  const hasPreviewRule =
    Boolean(editor.draft.name.trim()) ||
    editor.draft.priority !== 0 ||
    editor.draft.applyTo !== "all" ||
    editor.draft.productIds.length > 0 ||
    editor.draft.collectionIds.length > 0 ||
    editor.draft.tags.length > 0 ||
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
            onApplyToChange={(applyTo) => editor.updateDraft({ applyTo })}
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
            isLoadingCollections={
              editor.draft.applyTo === "collections" &&
              editor.draft.collectionIds.length > 0 &&
              collectionFetcher.state !== "idle"
            }
            formatMoney={(amount) => formatMoney(amount, currencyCode)}
          />
        </aside>
      </div>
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
