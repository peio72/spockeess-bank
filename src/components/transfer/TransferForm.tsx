"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckIcon from "@mui/icons-material/Check";
import MoveDownIcon from "@mui/icons-material/MoveDown";
import PaymentsIcon from "@mui/icons-material/Payments";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { AccountPicker } from "@/components/form/AccountPicker";
import { AmountField } from "@/components/form/AmountField";
import { FormTextField } from "@/components/form/FormTextField";
import { FreshOnReturn } from "@/components/form/FreshOnReturn";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeading } from "@/components/ui/PageHeading";
import { SectionTitle } from "@/components/ui/SectionTitle";
import type { AccountSummary } from "@/domain/account";
import {
  creditOf,
  debitOf,
  LABEL_MAX_LENGTH,
  quoteTransfer,
  type TransferError,
  type TransferRequest,
} from "@/domain/bank";
import { CURRENCIES } from "@/domain/currency";
import { formatMoney } from "@/format";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSnackbar } from "@/providers/SnackbarProvider";
import { ROUTES } from "@/routes";
import { transferFunds } from "@/server/actions";
import { preloadTransferProgress, TransferProgress } from "./TransferProgress";
import { type TransferFormValues, transferSchema } from "./transferSchema";

/** The shortest the transfer animation plays, however fast the bank answers: one whole flight of the rocket (140 frames at 30 fps). */
export const TRANSFER_ANIMATION_MS = 4700;

const INSUFFICIENT_FUNDS = "Insufficient funds in the source account";
const TRANSFERRED = "Funds transferred successfully";

/**
 * Why a transfer did not go through: a refusal of the rules, or no answer, after which nobody can
 * tell whether the money moved: the user checks before trying again, or it could move twice.
 */
type Failure = TransferError | "unconfirmed";

const ERROR_MESSAGES: Record<Failure, string> = {
  "insufficient-funds": INSUFFICIENT_FUNDS,
  "same-account": "The two accounts must be different",
  "invalid-amount": "Amount must be greater than zero",
  "amount-too-small": "This amount is worth less than a cent in the currency of one of the accounts",
  "unknown-account": "One of the accounts no longer exists",
  "balance-too-large": "The destination account cannot hold that much",
  "invalid-label": `Description must be at most ${LABEL_MAX_LENGTH} characters`,
  unconfirmed: "The bank did not confirm the transfer. Check the balances on the accounts page before trying again.",
};

/**
 * - editing: the form is open;
 * - reviewing: the form is valid and locked, waiting for a confirmation;
 * - processing: the transfer is sent, and the animation plays until the bank answers.
 */
type Step = "editing" | "reviewing" | "processing";

/**
 * Fields under review are read-only and outlined in green, rather than greyed out as disabled ones, which would
 * leave the keyboard's reach. Nothing about them invites an edit: no hover, no pointer, no caret, no dropdown arrow.
 */
const LOCKED_FIELD_SX = {
  "& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline": { borderColor: "success.main" },
  "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": { borderColor: "success.main" },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "success.main" },
  "& .MuiInputLabel-root, & .MuiInputLabel-root.Mui-focused": { color: "success.main" },
  "& .MuiOutlinedInput-root, & .MuiOutlinedInput-input, & .MuiSelect-select": { cursor: "default" },
  // A read-only field still shows a blinking caret once focused, which would read as editable.
  "& .MuiOutlinedInput-input": { caretColor: "transparent" },
  "& .MuiAutocomplete-endAdornment, & .MuiSelect-icon": { display: "none" },
};

/** "Balance: 1,500.00 USD", followed by the balance after the transfer once there is an amount. */
function balanceSummary(account: AccountSummary | undefined, change: number): ReactNode {
  if (!account) return " ";
  const current = `Balance: ${formatMoney(account.balance, account.currency)}`;
  if (change === 0) return current;
  return (
    <>
      {current} →{" "}
      {/* The figure the decision rests on stands out from the hint, unless the hint already reads as an error. */}
      <Box component="strong" sx={{ fontWeight: 500, color: "text.primary", ".Mui-error > &": { color: "inherit" } }}>
        {formatMoney(account.balance + change, account.currency)}
      </Box>{" "}
      after transfer
    </>
  );
}

interface TransferFormProps {
  accounts: readonly AccountSummary[];
  /** The destination to fill in: "Transfer to account" opens the form with it. */
  toId?: string;
}

export function TransferForm(props: TransferFormProps) {
  return (
    <FreshOnReturn>
      <TransferFormFields {...props} />
    </FreshOnReturn>
  );
}

function TransferFormFields({ accounts, toId: preselectedId }: TransferFormProps) {
  const router = useRouter();
  const { showSnackbar } = useSnackbar();
  const preselected = accounts.find((account) => account.id === preselectedId);

  const reducedMotion = usePrefersReducedMotion();
  const [step, setStep] = useState<Step>("editing");
  const [failure, setFailure] = useState<Failure | null>(null);
  /** The validated transfer under review, the one that gets executed. */
  const [request, setRequest] = useState<TransferRequest | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const previousStep = useRef(step);
  /** Counts the transfers sent: an answer to one the user has since left behind changes nothing here. */
  const attempt = useRef(0);

  const { control, handleSubmit, setValue, getFieldState } = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: { amount: 0, currency: preselected?.currency ?? "USD", toId: preselected?.id, label: "" },
  });

  const [amount, currency, fromId, toId] = useWatch({ control, name: ["amount", "currency", "fromId", "toId"] });
  const from = accounts.find((account) => account.id === fromId);
  const to = accounts.find((account) => account.id === toId);

  // A live preview of each side, shown as soon as that side is chosen.
  const debit = from ? debitOf(amount, currency, from) : 0;
  const credit = to ? creditOf(amount, currency, to) : 0;
  // Whether the account can cover the amount is the domain's call, asked as the user types.
  const quote = quoteTransfer(accounts, { fromId, toId, amount, currency });
  const insufficientFunds = !quote.ok && quote.error === "insufficient-funds";

  // The amount is expressed in the currency of the first account chosen, until the user picks one.
  const followCurrency = (account: AccountSummary | null, otherSideId: string | undefined) => {
    if (account && !otherSideId && !getFieldState("currency").isDirty) setValue("currency", account.currency);
  };

  const locked = step !== "editing";
  const lockedSx = locked ? LOCKED_FIELD_SX : undefined;

  const review = handleSubmit((values) => {
    if (step !== "editing") return;
    // The rules that will execute the transfer decide whether it can be reviewed.
    const quote = quoteTransfer(accounts, values);
    // Insufficient funds are already reported on the amount field, as the user types.
    setFailure(quote.ok || quote.error === "insufficient-funds" ? null : quote.error);
    if (!quote.ok) return;
    setRequest(values);
    setStep("reviewing");
    // The overlay is one click away: its animation is fetched now, so it never opens empty.
    preloadTransferProgress();
  });

  // Sent from the click, not from an effect: an effect can run twice, a transfer must not.
  const confirm = async () => {
    if (!request) return;
    const current = ++attempt.current;
    setStep("processing");
    // The animation is decoration: without it there is nothing to wait for but the bank.
    const flight = new Promise((resolve) => setTimeout(resolve, reducedMotion ? 0 : TRANSFER_ANIMATION_MS));
    const [result] = await Promise.all([transferFunds(request).catch(() => null), flight]);
    if (current !== attempt.current) {
      // The user left before the answer: the page they are on says how the transfer ended.
      if (!result) showSnackbar(ERROR_MESSAGES.unconfirmed, "warning");
      else if (result.ok) showSnackbar(TRANSFERRED, "success");
      else showSnackbar(`The transfer was not made. ${ERROR_MESSAGES[result.error]}`, "error");
      return;
    }

    if (!result) {
      setFailure("unconfirmed");
      setStep("editing");
    } else if (result.ok) {
      showSnackbar(TRANSFERRED, "success");
      router.push(ROUTES.accounts);
    } else {
      // The accounts changed since the review: someone else moved the money first.
      // The page is read again, so the balances on screen agree with the refusal.
      router.refresh();
      setFailure(result.error);
      setStep("editing");
    }
  };

  // Focus follows the step, once per change. On the review it lands on the summary, not on Confirm,
  // so a key held down cannot confirm by accident; back from it, on the button that opened it.
  useEffect(() => {
    if (step === "reviewing") summaryRef.current?.focus();
    if (step === "editing" && previousStep.current === "reviewing") submitRef.current?.focus();
    previousStep.current = step;
  }, [step]);

  // Leaving the page leaves the transfer in flight behind: its answer is told where the user went.
  useLayoutEffect(
    () => () => {
      attempt.current++;
    },
    [],
  );

  return (
    <>
      <TransferProgress open={step === "processing"} />
      {/* Inert while the transfer is processed: nothing under the overlay can be reached with the keyboard. */}
      <form onSubmit={review} noValidate autoComplete="off" inert={step === "processing"}>
        <PageHeading>Transfer funds</PageHeading>

        <Grid container columnSpacing={8} rowSpacing={6}>
          {/* The accounts come first, so the balance to spend is on screen before the amount is typed. */}
          <Grid size={{ xs: 12, lg: 6 }}>
            <SectionTitle icon={MoveDownIcon}>Accounts</SectionTitle>
            <Grid container rowSpacing={3} columnSpacing={4}>
              <Grid size={12}>
                <AccountPicker
                  control={control}
                  name="fromId"
                  label="From account"
                  autoFocus
                  // An account cannot be on both sides of a transfer.
                  accounts={accounts.filter((account) => account.id !== toId)}
                  helperText={balanceSummary(from, -debit)}
                  onPick={(account) => followCurrency(account, toId)}
                  error={insufficientFunds}
                  readOnly={locked}
                  sx={lockedSx}
                />
              </Grid>
              <Grid size={12}>
                <AccountPicker
                  control={control}
                  name="toId"
                  label="To account"
                  accounts={accounts.filter((account) => account.id !== fromId)}
                  helperText={balanceSummary(to, credit)}
                  onPick={(account) => followCurrency(account, fromId)}
                  readOnly={locked}
                  sx={lockedSx}
                />
              </Grid>
            </Grid>
          </Grid>

          <Grid size={{ xs: 12, lg: 6 }}>
            <SectionTitle icon={PaymentsIcon}>Amount</SectionTitle>
            <Grid container rowSpacing={3} columnSpacing={4}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller
                  control={control}
                  name="amount"
                  render={({ field: { ref, value, onChange, onBlur }, fieldState: { error } }) => (
                    <AmountField
                      sx={lockedSx}
                      label="Amount"
                      fullWidth
                      value={value}
                      onChange={onChange}
                      onBlur={onBlur}
                      inputRef={ref}
                      error={!!error || insufficientFunds}
                      // A line is kept under the field when it has nothing to say, so the rows of the two sections stay level.
                      helperText={error?.message ?? (insufficientFunds ? INSUFFICIENT_FUNDS : " ")}
                      slotProps={{ htmlInput: { readOnly: locked } }}
                    />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormTextField
                  sx={lockedSx}
                  control={control}
                  name="currency"
                  label="Currency"
                  select
                  fullWidth
                  slotProps={{ select: { readOnly: locked } }}
                >
                  {CURRENCIES.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </FormTextField>
              </Grid>
              <Grid size={12}>
                <FormTextField
                  sx={lockedSx}
                  control={control}
                  name="label"
                  label="Description"
                  fullWidth
                  slotProps={{
                    htmlInput: { readOnly: locked, maxLength: LABEL_MAX_LENGTH },
                    // Left empty, its label sits above it from the start: a click on it moves nothing.
                    inputLabel: { shrink: locked || undefined },
                  }}
                />
              </Grid>
            </Grid>
          </Grid>

          {step === "reviewing" && (
            <Grid size={12}>
              {/* What each account moves, in its own currency: the conversion is checked where it is confirmed. */}
              <Alert severity="info" tabIndex={-1} ref={summaryRef}>
                {from && to && (
                  <>
                    <strong>
                      {from.firstName} {from.lastName} pays {formatMoney(debit, from.currency)}. {to.firstName}{" "}
                      {to.lastName} receives {formatMoney(credit, to.currency)}.
                    </strong>{" "}
                  </>
                )}
                Nothing has moved yet: check, then confirm.
              </Alert>
            </Grid>
          )}

          {failure && (
            <Grid size={12}>
              <Alert severity="error">{ERROR_MESSAGES[failure]}</Alert>
            </Grid>
          )}

          <Grid size={12}>
            {step === "editing" ? (
              <Stack key="editing" direction="row" spacing={2}>
                <LinkButton href={preselected ? ROUTES.viewAccount(preselected.id) : ROUTES.accounts}>
                  Cancel
                </LinkButton>
                <Button ref={submitRef} type="submit" variant="contained" startIcon={<MoveDownIcon />}>
                  Transfer
                </Button>
              </Stack>
            ) : (
              // Its own key: React must not turn the clicked "Transfer" button into "Confirm transfer".
              <Stack key="reviewing" direction="row" spacing={2}>
                <Button startIcon={<ArrowBackIcon />} onClick={() => setStep("editing")}>
                  Modify
                </Button>
                <Button
                  variant="contained"
                  startIcon={<CheckIcon />}
                  onClick={(event) => {
                    // The second click of a double-click on "Transfer" is not a confirmation.
                    if (event.detail < 2) confirm();
                  }}
                >
                  Confirm transfer
                </Button>
              </Stack>
            )}
          </Grid>
        </Grid>
      </form>
    </>
  );
}
