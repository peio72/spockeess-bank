import Autocomplete from "@mui/material/Autocomplete";
import type { SxProps, Theme } from "@mui/material/styles";
import TextField from "@mui/material/TextField";
import type { ReactNode } from "react";
import { type Control, type FieldPath, type FieldValues, useController } from "react-hook-form";
import { type AccountSummary, accountLabel } from "@/domain/account";

interface AccountPickerProps<Values extends FieldValues> {
  control: Control<Values>;
  /** Form field that holds the id of the chosen account. */
  name: FieldPath<Values>;
  label: string;
  /** Accounts offered, searchable by owner id, name or currency. */
  accounts: readonly AccountSummary[];
  /** Shown under the field when it has no validation error. */
  helperText: ReactNode;
  /** Marks the field as invalid for a reason the form schema does not know about. */
  error?: boolean;
  readOnly?: boolean;
  autoFocus?: boolean;
  /** Called with the account the user picks, or null when the field is cleared. */
  onPick?: (account: AccountSummary | null) => void;
  sx?: SxProps<Theme>;
}

/** Searchable account selector bound to a react-hook-form field. */
export function AccountPicker<Values extends FieldValues>({
  control,
  name,
  label,
  accounts,
  helperText,
  error = false,
  readOnly = false,
  autoFocus = false,
  onPick,
  sx,
}: AccountPickerProps<Values>) {
  const { field, fieldState } = useController({ control, name });

  return (
    <Autocomplete
      options={accounts}
      getOptionLabel={accountLabel}
      getOptionKey={(account) => account.id}
      value={accounts.find((account) => account.id === field.value) ?? null}
      onChange={(_event, account) => {
        field.onChange(account?.id ?? "");
        onPick?.(account);
      }}
      onBlur={field.onBlur}
      readOnly={readOnly}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          autoFocus={autoFocus}
          inputRef={field.ref}
          error={!!fieldState.error || error}
          helperText={fieldState.error?.message ?? helperText}
          sx={sx}
        />
      )}
    />
  );
}
