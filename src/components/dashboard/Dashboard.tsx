"use client";

import MoveDownIcon from "@mui/icons-material/MoveDown";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import PieChartIcon from "@mui/icons-material/PieChart";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeading } from "@/components/ui/PageHeading";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { type BankSummary, type Holding, REPORTING_CURRENCY, type RecentTransfer } from "@/domain/summary";
import { formatDateTime, formatMoney } from "@/format";
import { ROUTES } from "@/routes";

const percentFormat = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

/** Side by side, both framed sections stretch to the taller one, so their bottom edges line up whatever the data. */
const SECTION_SX = { display: "flex", flexDirection: "column" } as const;

/** The first page of the bank: a few figures, where the money is, and the latest transfers. */
export function Dashboard({ summary }: { summary: BankSummary }) {
  return (
    <>
      <PageHeading
        actions={
          <>
            <LinkButton href={ROUTES.newAccount} variant="outlined" startIcon={<PersonAddIcon />}>
              Create account
            </LinkButton>
            <LinkButton href={ROUTES.transfer} variant="contained" startIcon={<MoveDownIcon />}>
              Transfer funds
            </LinkButton>
          </>
        }
      >
        Dashboard
      </PageHeading>

      <Grid container component="dl" spacing={3} sx={{ m: 0, mb: 6 }}>
        <Figure label="Total assets" value={formatMoney(summary.totalAssets, REPORTING_CURRENCY)} wide prominent />
        <Figure label="Accounts" value={summary.accounts.toLocaleString("en-US")} />
        <Figure label="Transfers made" value={summary.transfers.toLocaleString("en-US")} />
        <Figure label="Amount transferred" value={formatMoney(summary.transferred, REPORTING_CURRENCY)} wide />
      </Grid>

      {/* Framed like the figures above, so the same gutter between them. */}
      <Grid container columnSpacing={3} rowSpacing={6}>
        {/* Side by side only on a wide screen: beside the menu, a laptop has room for neither without wrapping. */}
        <Grid component="section" size={{ xs: 12, xl: 4 }} sx={SECTION_SX}>
          <SectionTitle icon={PieChartIcon}>Assets by currency</SectionTitle>
          {summary.holdings.length === 0 ? (
            <Typography>No accounts yet.</Typography>
          ) : (
            <Paper variant="outlined" component="ul" sx={{ listStyle: "none", m: 0, px: 2, py: 1, flexGrow: 1 }}>
              {summary.holdings.map((holding) => (
                <HoldingRow key={holding.currency} holding={holding} />
              ))}
            </Paper>
          )}
        </Grid>

        <Grid component="section" size={{ xs: 12, xl: 8 }} sx={SECTION_SX}>
          <SectionTitle icon={SwapHorizIcon}>Recent transfers</SectionTitle>
          {summary.recentTransfers.length === 0 ? (
            <Typography>No transfers yet.</Typography>
          ) : (
            // A list on a phone, a table elsewhere: the stylesheet picks one, so the first paint is the right one.
            <>
              <TransferList transfers={summary.recentTransfers} />
              <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ flexGrow: 1, display: { xs: "none", sm: "block" } }}
              >
                <Table size="small" aria-label="Recent transfers">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>From</TableCell>
                      <TableCell>To</TableCell>
                      <TableCell align="right">Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {summary.recentTransfers.map((transfer) => (
                      <TableRow key={transfer.id}>
                        <TableCell>{formatDateTime(transfer.date)}</TableCell>
                        <TableCell>
                          <AccountLink id={transfer.fromAccountId} label={transfer.from} underline="hover" />
                        </TableCell>
                        <TableCell>
                          <AccountLink id={transfer.toAccountId} label={transfer.to} underline="hover" />
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                          {formatMoney(transfer.amount, transfer.currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </Grid>
      </Grid>
    </>
  );
}

interface FigureProps {
  label: string;
  value: string;
  /** An amount, too long to share a phone's row. */
  wide?: boolean;
  /** The figure the page is opened for. */
  prominent?: boolean;
}

function Figure({ label, value, wide = false, prominent = false }: FigureProps) {
  return (
    <Grid
      size={{ xs: wide ? 12 : 6, sm: 6, xl: 3 }}
      sx={{ p: { xs: 2, sm: 3 }, border: 1, borderColor: prominent ? "primary.main" : "divider", borderRadius: 1 }}
    >
      <Typography component="dt" variant="body2" sx={{ color: "text.secondary" }}>
        {label}
      </Typography>
      <Typography component="dd" variant="h5" sx={{ m: 0, mt: 1, fontWeight: prominent ? 700 : 400 }}>
        {value}
      </Typography>
    </Grid>
  );
}

/**
 * An account of a transfer: a link to its page, or its name alone once it is deleted. In the table, where
 * each link has a cell of its own, the underline waits for the pointer; in a line of text it stays.
 */
function AccountLink({ id, label, underline }: { id: string | null; label: string; underline?: "hover" }) {
  if (id === null) return label;
  return (
    <MuiLink component={Link} href={ROUTES.viewAccount(id)} underline={underline}>
      {label}
    </MuiLink>
  );
}

/** A phone cannot fit four columns: each transfer reads as an amount, its date, and who paid whom. */
function TransferList({ transfers }: { transfers: readonly RecentTransfer[] }) {
  return (
    <Box
      component="ul"
      aria-label="Recent transfers"
      sx={{ listStyle: "none", p: 0, m: 0, display: { xs: "block", sm: "none" } }}
    >
      {transfers.map((transfer) => (
        <Box component="li" key={transfer.id} sx={{ py: 1.5, borderBottom: 1, borderColor: "divider" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 2 }}>
            <Typography sx={{ fontWeight: 700 }}>{formatMoney(transfer.amount, transfer.currency)}</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {formatDateTime(transfer.date)}
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            <AccountLink id={transfer.fromAccountId} label={transfer.from} /> →{" "}
            <AccountLink id={transfer.toAccountId} label={transfer.to} />
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function HoldingRow({ holding }: { holding: Holding }) {
  const accounts = `${holding.accounts} ${holding.accounts === 1 ? "account" : "accounts"}`;
  return (
    <Box component="li" sx={{ py: 1 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 1 }}>
        <Typography>
          <strong>{holding.currency}</strong>{" "}
          <Typography component="span" variant="body2" sx={{ color: "text.secondary" }}>
            {accounts}
          </Typography>
        </Typography>
        <Typography>
          {formatMoney(holding.balance, holding.currency)}{" "}
          <Typography component="span" variant="body2" sx={{ color: "text.secondary" }}>
            {percentFormat.format(holding.share)}
          </Typography>
        </Typography>
      </Box>
      {/* The percentage is the information; the bar only draws it. */}
      <LinearProgress
        variant="determinate"
        value={holding.share * 100}
        aria-hidden
        sx={{ height: 6, borderRadius: 3 }}
      />
    </Box>
  );
}
