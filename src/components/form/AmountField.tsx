import TextField, { type TextFieldProps } from "@mui/material/TextField";
import type { ClipboardEvent, SyntheticEvent } from "react";
import { type Cents, parseAmountInput, parsePastedAmount } from "@/domain/money";
import { formatAmount } from "@/format";

type AmountFieldProps = Omit<TextFieldProps, "value" | "onChange" | "onSelect" | "type"> & {
  value: Cents;
  onChange: (value: Cents) => void;
};

/** Digits always enter and leave from the right, wherever the user clicked. */
function keepCaretAtEnd(event: SyntheticEvent<HTMLDivElement>) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const end = input.value.length;
  if (input.selectionStart !== end || input.selectionEnd !== end) input.setSelectionRange(end, end);
}

/**
 * Amount input that fills from the right like an ATM keypad: typing 1, 2, 3
 * shows 0.01, 0.12, 1.23. The value is always a valid amount in cents, so
 * there is no decimal separator to type. A paste is read as written instead.
 */
export function AmountField({ value, onChange, slotProps, ...props }: AmountFieldProps) {
  return (
    <TextField
      {...props}
      value={formatAmount(value)}
      onChange={(event) => onChange(parseAmountInput(event.target.value))}
      onSelect={keepCaretAtEnd}
      onPaste={(event: ClipboardEvent<HTMLDivElement>) => {
        // Browsers still fire paste on a read-only field: the amount under review must not change.
        if (event.target instanceof HTMLInputElement && event.target.readOnly) return;
        // A pasted amount is written with its decimals: read as keypad digits, "12.5" would become 1.25.
        event.preventDefault();
        const pasted = parsePastedAmount(event.clipboardData.getData("text"));
        if (pasted !== undefined) onChange(pasted);
      }}
      // Right-aligned like every amount the app shows, so the cents stay under the cents.
      slotProps={{
        ...slotProps,
        htmlInput: { inputMode: "numeric", style: { textAlign: "right" }, ...slotProps?.htmlInput },
      }}
    />
  );
}
