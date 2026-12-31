import { useEffect, useRef, useState } from "react";
import { getEventValue } from "../rule-utils";
import type { PricingRule } from "../types";

type Props = {
  draft: PricingRule;
  onChange: (update: Partial<PricingRule>) => void;
};

export function GeneralInformation({ draft, onChange }: Props) {
  const [priorityError, setPriorityError] = useState("");
  const priorityFieldRef =
    useRef<HTMLElementTagNameMap["s-number-field"]>(null);
  const priorityValueRef = useRef(String(draft.priority));

  useEffect(() => {
    priorityValueRef.current = String(draft.priority);
  }, [draft.priority]);

  useEffect(() => {
    const field = priorityFieldRef.current;
    if (!field) return;

    const allowedKeys = new Set([
      "Backspace",
      "Delete",
      "Tab",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
      "Enter",
      "Escape",
    ]);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        allowedKeys.has(event.key) ||
        /^\d$/.test(event.key)
      ) {
        return;
      }
      event.preventDefault();
    };
    const handlePaste = (event: ClipboardEvent) => {
      const pastedValue = event.clipboardData?.getData("text") ?? "";
      if (!/^\d+$/.test(pastedValue)) {
        event.preventDefault();
        setPriorityError(
          "Priority must be a whole number between 0 and 99.",
        );
      }
    };

    field.addEventListener("keydown", handleKeyDown);
    field.addEventListener("paste", handlePaste);
    return () => {
      field.removeEventListener("keydown", handleKeyDown);
      field.removeEventListener("paste", handlePaste);
    };
  }, []);

  return (
    <s-section heading="General information">
      <div className="pricing-rule-fields">
        <s-text-field
          label="Name"
          value={draft.name}
          onInput={(event) => {
            onChange({ name: getEventValue(event) });
          }}
          required
        />
        <s-number-field
          ref={priorityFieldRef}
          label="Priority"
          min={0}
          max={99}
          step={1}
          value={String(draft.priority)}
          details="Optional. Enter a whole number from 0 to 99."
          onInput={(event) => {
            const value = getEventValue(event).trim();
            const field =
              event.currentTarget as HTMLElementTagNameMap["s-number-field"];
            if (value === "") {
              setPriorityError("");
              priorityValueRef.current = "";
              return;
            }

            if (!/^\d+$/.test(value)) {
              setPriorityError(
                "Priority must be a whole number between 0 and 99.",
              );
              field.value = priorityValueRef.current;
              return;
            }

            priorityValueRef.current = value;
            setPriorityError(
              Number(value) > 99
                ? "Priority must be a whole number between 0 and 99."
                : "",
            );
          }}
          onBlur={(event) => {
            const value = priorityValueRef.current || "0";
            const priority = Number(value);
            priorityValueRef.current = value;
            event.currentTarget.value = value;
            setPriorityError(
              priority > 99
                ? "Priority must be a whole number between 0 and 99."
                : "",
            );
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
