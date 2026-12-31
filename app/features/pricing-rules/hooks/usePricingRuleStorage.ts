import { useEffect, useState } from "react";
import { emptyDraft, getStorageKey } from "../rule-utils";
import type { PricingRule } from "../types";

// Quản lý draft, đọc/ghi danh sách rule trong localStorage và kiểm tra trước khi lưu.
export function usePricingRuleStorage(shop: string) {
  const [draft, setDraft] = useState<PricingRule>(emptyDraft);
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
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

  function updateDraft(update: Partial<PricingRule>) {
    setFormSuccess("");
    setDraft((current) => ({ ...current, ...update }));
  }

  function saveRule() {
    setFormError("");
    setFormSuccess("");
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
    if (draft.applyTo === null) {
      setFormError("Select where this pricing rule applies.");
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
    if (draft.priceMode === null) {
      setFormError("Select a pricing method.");
      return;
    }
    if (
      draft.amount === null ||
      !Number.isFinite(draft.amount) ||
      draft.amount < 0
    ) {
      const amountLabel =
        draft.priceMode === "fixed"
          ? "fixed product price"
          : draft.priceMode === "amount"
            ? "discount amount"
            : "discount percentage";
      setFormError(`Enter a ${amountLabel} greater than or equal to 0.`);
      return;
    }
    if (draft.priceMode === "percentage" && draft.amount > 100) {
      setFormError("Discount percentage must be between 0 and 100.");
      return;
    }
    const updatedRule = {
      ...draft,
      amount: draft.amount,
      id: draft.id || crypto.randomUUID(),
    };
    const updatedRules = [
      updatedRule,
      ...rules.filter((rule) => rule.id !== updatedRule.id),
    ];
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(updatedRules));
      setRules(updatedRules);
      setDraft(emptyDraft());
      setFormSuccess("Pricing rule saved successfully.");
    } catch (error) {
      console.error("Could not save pricing rules to local storage.", error);
      setFormError("Could not save this rule in your browser.");
    }
  }

  return {
    draft,
    rules,
    storageReady,
    formError,
    formSuccess,
    updateDraft,
    saveRule,
  };
}
