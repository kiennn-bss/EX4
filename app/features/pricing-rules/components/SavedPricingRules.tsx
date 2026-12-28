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
      <s-table variant="auto">
        <s-table-header-row>
          <s-table-header listSlot="primary">Name</s-table-header>
          <s-table-header listSlot="secondary">Priority</s-table-header>
          <s-table-header listSlot="inline">Status</s-table-header>
          <s-table-header listSlot="inline">Actions</s-table-header>
        </s-table-header-row>
        <s-table-body>
          {rules.map((rule) => (
            <s-table-row key={rule.id}>
              <s-table-cell>
                <s-button variant="tertiary" onClick={() => onSelect(rule)}>
                  {rule.name}
                </s-button>
              </s-table-cell>
              <s-table-cell>{rule.priority}</s-table-cell>
              <s-table-cell>
                {rule.enabled ? "Enabled" : "Disabled"}
              </s-table-cell>
              <s-table-cell>
                <s-button
                  variant="tertiary"
                  tone="critical"
                  onClick={() => onDelete(rule.id)}
                >
                  Delete
                </s-button>
              </s-table-cell>
            </s-table-row>
          ))}
        </s-table-body>
      </s-table>
    </s-section>
  );
}
