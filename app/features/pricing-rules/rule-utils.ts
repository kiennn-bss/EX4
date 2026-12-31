import type { PricingRule, Product } from "./types";

export const STORAGE_KEY_PREFIX = "pricing-rules-v1";

export const emptyDraft = (): PricingRule => ({
  id: "",
  name: "",
  priority: 0,
  enabled: true,
  applyTo: null,
  productIds: [],
  collectionIds: [],
  tags: [],
  priceMode: null,
  amount: null,
});

export function getStorageKey(shop: string) {
  return `${STORAGE_KEY_PREFIX}:${shop}`;
}

export function getEventValue(event: Event) {
  return (event.currentTarget as HTMLInputElement).value;
}

export function getMatchingProducts(
  products: Product[],
  rule: PricingRule,
  productsByCollection: Record<string, string[]> | undefined,
) {
  switch (rule.applyTo) {
    case null:
      return [];
    case "all":
      return products;
    case "products":
      return products.filter((product) => rule.productIds.includes(product.id));
    case "collections": {
      const productIds = new Set(
        rule.collectionIds.flatMap(
          (collectionId) => productsByCollection?.[collectionId] ?? [],
        ),
      );
      return products.filter((product) => productIds.has(product.id));
    }
    case "tags":
      return products.filter((product) =>
        product.tags.some((tag) => rule.tags.includes(tag)),
      );
  }
}

export function getPreviewPrice(originalPrice: number, rule: PricingRule) {
  if (
    rule.amount === null ||
    rule.priceMode === null ||
    !Number.isFinite(rule.amount)
  ) {
    return originalPrice;
  }

  switch (rule.priceMode) {
    case "fixed":
      return rule.amount;
    case "amount":
      return Math.max(0, originalPrice - rule.amount);
    case "percentage":
      return Math.max(0, originalPrice * (1 - rule.amount / 100));
  }
}

export function formatMoney(amount: number, currencyCode: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currencyCode,
  }).format(amount);
}

export function getCurrencySymbol(currencyCode: string) {
  return (
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currencyCode
  );
}
