import { getEventValue } from "../rule-utils";
import type { PricingRule } from "../types";
import { useState } from "react";

type Props = {
  draft: PricingRule;
  onChange: (update: Partial<PricingRule>) => void;
};

export function GeneralInformation({ draft, onChange }: Props) {
  const [priorityError, setPriorityError] = useState("");
  const [nameTouched, setNameTouched] = useState(false);

  return (
    <s-section heading="General information">
      <div className="pricing-rule-fields">
        <s-text-field
          label="Name"
          value={draft.name}
          onInput={(event) => {
            setNameTouched(true);
            onChange({ name: getEventValue(event) });
          }}
          onBlur={() => setNameTouched(true)}
          required
        />
        {nameTouched && !draft.name.trim() && (
          <p className="pricing-rule-field-error" role="alert">
            Rule name is required.
          </p>
        )}
        <s-number-field
          label="Priority"
          min={0}
          max={99}
          step={1}
          value={String(draft.priority)}
          details="Optional. Enter a whole number from 0 to 99."
          onInput={(event) => {
            const value = getEventValue(event);
            if (value === "") {
              setPriorityError("");
              onChange({ priority: 0 });
              return;
            }

            const priority = Number(value);
            if (!Number.isInteger(priority) || priority < 0 || priority > 99) {
              setPriorityError(
                "Priority must be a whole number between 0 and 99.",
              );
              onChange({ priority: Number.NaN });
              return;
            }

            setPriorityError("");
            onChange({ priority });
          }}
        />
        {priorityError && (
          <p className="pricing-rule-field-error" role="alert">
            {priorityError}
          </p>
        )}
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
