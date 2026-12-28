import type { PricingRule } from "../types";

type Props = {
  rules: PricingRule[];
  onSelect: (rule: PricingRule) => void;
  onDelete: (ruleId: string) => void;
};

export function SavedPricingRules({ rules, onSelect, onDelete }: Props) {
  if (!rules.length) return null;

  return (
    <s-section heading="Saved pricing rules">
      <div className="pricing-rule-saved-rules">
        {rules.map((rule) => (
          <div className="pricing-rule-saved-rule" key={rule.id}>
            <button
              className="pricing-rule-name"
              type="button"
              onClick={() => onSelect(rule)}
            >
              {rule.name}
            </button>
            <span>Priority {rule.priority}</span>
            <span
              className={
                rule.enabled ? "pricing-rule-enabled" : "pricing-rule-disabled"
              }
            >
              {rule.enabled ? "Enabled" : "Disabled"}
            </span>
            <s-button
              variant="tertiary"
              tone="critical"
              onClick={() => onDelete(rule.id)}
            >
              Delete
            </s-button>
          </div>
        ))}
      </div>
    </s-section>
  );
}
