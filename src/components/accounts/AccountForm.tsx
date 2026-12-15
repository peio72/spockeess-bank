"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import PersonIcon from "@mui/icons-material/Person";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import SaveIcon from "@mui/icons-material/Save";
import SyncIcon from "@mui/icons-material/Sync";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { AmountField } from "@/components/form/AmountField";
import { FormTextField } from "@/components/form/FormTextField";
import { FreshOnReturn } from "@/components/form/FreshOnReturn";
import { LinkButton } from "@/components/ui/LinkButton";
import { BANK_UNREACHABLE } from "@/components/ui/messages";
import { PageHeading } from "@/components/ui/PageHeading";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { type AccountSummary, generateOwnerId, NAME_MAX_LENGTH } from "@/domain/account";
import { CURRENCIES } from "@/domain/currency";
import { useSnackbar } from "@/providers/SnackbarProvider";
import { ROUTES } from "@/routes";
import { createAccount, updateAccount } from "@/server/actions";
import { type AccountFormValues, accountSchema } from "./accountSchema";

/** A new account starts without a currency: it has to be chosen. */
const EMPTY = { ownerId: "", firstName: "", lastName: "", balance: 0 };

/** The fields of the form, and nothing else of the account. */
const formValues = ({ ownerId, firstName, lastName, currency, balance }: AccountSummary): AccountFormValues => ({
  ownerId,
  firstName,
  lastName,
  currency,
  balance,
});

// The limit applies after the filter: a pasted "123 456 789" keeps all nine digits.
const ownerIdDigits = (value: string) => value.replace(/\D/g, "").slice(0, 9);

interface AccountFormProps {
  /** The account to edit; none to create one. */
  account?: AccountSummary;
  /** The owner IDs of the bank, so that "Generate" proposes one nobody has. */
  ownerIds: readonly string[];
}

/** Creates an account, or edits the one it is given. */
export function AccountForm(props: AccountFormProps) {
  return (
    <FreshOnReturn>
      <AccountFormFields {...props} />
    </FreshOnReturn>
  );
}

function AccountFormFields({ account, ownerIds }: AccountFormProps) {
  const router = useRouter();
  const { showSnackbar } = useSnackbar();
  // The balance the form opened with, the one its balance field started from, even if the page is read again meanwhile.
  const [openedBalance] = useState(account?.balance ?? 0);

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { isDirty, isSubmitting },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: account ? formValues(account) : EMPTY,
  });

  const save = handleSubmit(async ({ currency, ...details }) => {
    if (account && !isDirty) {
      router.push(ROUTES.accounts);
      return;
    }

    const saving = account
      ? updateAccount(account.id, { ...details, expectedBalance: openedBalance })
      : createAccount({ ...details, currency });
    const result = await saving.catch(() => null);
    if (!result) {
      showSnackbar(BANK_UNREACHABLE, "error");
      return;
    }

    if (result.ok) {
      showSnackbar(account ? "Account updated successfully" : "Account created successfully", "success");
      router.push(ROUTES.accounts);
    } else if (result.error === "duplicate-account") {
      const message = `This owner already has a ${account?.currency ?? currency} account`;
      setError("ownerId", { message }, { shouldFocus: true });
    } else if (result.error === "balance-changed") {
      const message = "Money moved since this page was opened: reload it to see the balance before changing it";
      setError("balance", { message }, { shouldFocus: true });
    } else if (result.error === "unknown-account") {
      // The account was deleted while it was being edited, by someone else or in another tab.
      showSnackbar("This account no longer exists", "error");
      router.push(ROUTES.accounts);
    } else {
      // The schema checks the same rules as the domain: reaching this means they have drifted apart.
      showSnackbar("These account details are not valid", "error");
    }
  });

  const fillOwnerId = () => {
    const ownerId = generateOwnerId(ownerIds, Math.random);
    setValue("ownerId", ownerId, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <form onSubmit={save} noValidate autoComplete="off">
      <PageHeading>{account ? `Edit account ${account.ownerId} · ${account.currency}` : "Create account"}</PageHeading>
      <Grid container columnSpacing={8} rowSpacing={6}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionTitle icon={PersonIcon}>Customer</SectionTitle>
          <Grid container rowSpacing={3} columnSpacing={4}>
            <Grid size={{ xs: 12, sm: 6, lg: 12 }}>
              <FormTextField
                control={control}
                name="ownerId"
                label="Owner ID"
                helperText="Nine digits"
                fullWidth
                transform={ownerIdDigits}
                slotProps={{
                  htmlInput: { inputMode: "numeric" },
                  // Inside the field it fills: every field of the form then starts and ends on the same two columns.
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <Button size="small" startIcon={<SyncIcon />} onClick={fillOwnerId}>
                          Generate
                        </Button>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Grid>
            <Grid size={6} sx={{ display: { xs: "none", sm: "block", lg: "none" } }} />
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField
                control={control}
                name="firstName"
                label="First name"
                fullWidth
                slotProps={{ htmlInput: { maxLength: NAME_MAX_LENGTH } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField
                control={control}
                name="lastName"
                label="Last name"
                fullWidth
                slotProps={{ htmlInput: { maxLength: NAME_MAX_LENGTH } }}
              />
            </Grid>
          </Grid>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionTitle icon={AccountBalanceWalletIcon}>Funds</SectionTitle>
          <Grid container rowSpacing={3} columnSpacing={4}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                control={control}
                name="balance"
                render={({ field: { ref, value, onChange, onBlur }, fieldState: { error } }) => (
                  <AmountField
                    label="Balance"
                    fullWidth
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    inputRef={ref}
                    error={error !== undefined}
                    helperText={
                      error?.message ??
                      (account ? "A change of balance is recorded in the history as an adjustment." : " ")
                    }
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormTextField
                control={control}
                name="currency"
                label="Currency"
                select
                fullWidth
                disabled={!!account}
                helperText={account ? "The currency of an account cannot be changed." : undefined}
              >
                {CURRENCIES.map((currency) => (
                  <MenuItem key={currency} value={currency}>
                    {currency}
                  </MenuItem>
                ))}
              </FormTextField>
            </Grid>
          </Grid>
        </Grid>

        <Grid size={12}>
          <Stack direction="row" spacing={2}>
            <LinkButton href={account ? ROUTES.viewAccount(account.id) : ROUTES.accounts}>Cancel</LinkButton>
            {/* Disabled while the bank answers, so a second click cannot send the form twice. */}
            <Button
              type="submit"
              variant="contained"
              loading={isSubmitting}
              loadingPosition="start"
              startIcon={account ? <SaveIcon /> : <PersonAddIcon />}
            >
              {account ? "Update" : "Create"}
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </form>
  );
}
