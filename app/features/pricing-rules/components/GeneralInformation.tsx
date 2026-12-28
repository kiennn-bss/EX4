import { getEventValue } from "../rule-utils";
import type { PricingRule } from "../types";

type Props = {
  draft: PricingRule;
  onChange: (update: Partial<PricingRule>) => void;
};

export function GeneralInformation({ draft, onChange }: Props) {
  return (
    <s-section heading="General information">
      <div className="pricing-rule-fields">
        <s-text-field
          label="Name"
          value={draft.name}
          onInput={(event) => onChange({ name: getEventValue(event) })}
          required
        />
        <s-number-field
          label="Priority"
          min={0}
          max={99}
          step={1}
          value={String(draft.priority)}
          details="Enter a whole number from 0 to 99. 0 is the highest priority."
          onInput={(event) => {
            const value = getEventValue(event);
            onChange({ priority: value === "" ? -1 : Number(value) });
          }}
        />
        <s-select
          label="Status"
          value={draft.enabled ? "enabled" : "disabled"}
          onChange={(event) =>
            onChange({ enabled: getEventValue(event) === "enabled" })
          }
        >
          <s-option value="enabled">Enabled</s-option>
          <s-option value="disabled">Disabled</s-option>
        </s-select>
      </div>
    </s-section>
  );
}
