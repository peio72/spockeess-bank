import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import EditIcon from "@mui/icons-material/Edit";
import MoveDownIcon from "@mui/icons-material/MoveDown";
import PersonIcon from "@mui/icons-material/Person";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeading } from "@/components/ui/PageHeading";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { type Account, withoutHistory } from "@/domain/account";
import { formatMoney } from "@/format";
import { ROUTES } from "@/routes";
import { DeleteAccountButton } from "./DeleteAccountButton";
import { TransactionHistory } from "./TransactionHistory";

function Detail({ label, value, prominent = false }: { label: string; value: string; prominent?: boolean }) {
  return (
    <div>
      <Typography component="dt" variant="overline" sx={{ color: "text.secondary", display: "block" }}>
        {label}
      </Typography>
      {/* Smaller than the section title above it, so the title leads; only the balance stands out. */}
      <Typography
        component="dd"
        variant={prominent ? "h4" : "body1"}
        sx={{ m: 0, fontWeight: prominent ? undefined : 500 }}
      >
        {value}
      </Typography>
    </div>
  );
}

/** Values side by side, each as wide as what it holds, so they read as one line and not as a stretched table. */
function DetailList({ children }: { children: ReactNode }) {
  return (
    <Box
      component="dl"
      sx={{ m: 0, display: "flex", flexWrap: "wrap", alignItems: "flex-end", columnGap: 8, rowGap: 3 }}
    >
      {children}
    </Box>
  );
}

/** Read-only page of an account: its details as plain text, and its transaction history. */
export function AccountDetails({ account }: { account: Account }) {
  return (
    <>
      <PageHeading
        actions={
          <>
            {/* Kept away from the main action, where a hurried click would land. */}
            <DeleteAccountButton account={withoutHistory(account)} />
            <LinkButton href={ROUTES.editAccount(account.id)} variant="outlined" startIcon={<EditIcon />}>
              Edit
            </LinkButton>
            <LinkButton href={ROUTES.transferTo(account.id)} variant="contained" startIcon={<MoveDownIcon />}>
              Transfer to this account
            </LinkButton>
          </>
        }
      >
        {/* An owner may hold one account per currency: the currency is part of what names this one. */}
        Account {account.ownerId} · {account.currency}
      </PageHeading>

      <Grid container columnSpacing={8} rowSpacing={6}>
        <Grid component="section" size={{ xs: 12, lg: 6 }}>
          <SectionTitle icon={PersonIcon}>Customer</SectionTitle>
          <DetailList>
            <Detail label="Owner ID" value={account.ownerId} />
            <Detail label="First name" value={account.firstName} />
            <Detail label="Last name" value={account.lastName} />
          </DetailList>
        </Grid>
        <Grid component="section" size={{ xs: 12, lg: 6 }}>
          <SectionTitle icon={AccountBalanceWalletIcon}>Funds</SectionTitle>
          <DetailList>
            <Detail label="Balance" value={formatMoney(account.balance, account.currency)} prominent />
          </DetailList>
        </Grid>
        <Grid size={12}>
          <TransactionHistory account={account} />
        </Grid>
      </Grid>
    </>
  );
}
