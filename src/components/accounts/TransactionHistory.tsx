import TimelineIcon from "@mui/icons-material/Timeline";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { SectionTitle } from "@/components/ui/SectionTitle";
import type { Account } from "@/domain/account";
import { formatDateTime, formatMoney, formatRate } from "@/format";

/** The operations of an account, most recent first. */
export function TransactionHistory({ account }: { account: Account }) {
  const transactions = account.transactions.toReversed();

  return (
    <section>
      <SectionTitle icon={TimelineIcon}>Transaction history</SectionTitle>
      {transactions.length === 0 ? (
        <Typography>No transactions yet.</Typography>
      ) : (
        // Cells keep to one line: on a narrow screen the table scrolls sideways rather than stacking a date on four lines.
        // A region that scrolls must take the keyboard focus, so it can be scrolled without a mouse.
        <TableContainer
          component={Paper}
          variant="outlined"
          tabIndex={0}
          role="region"
          aria-label="Transaction history"
        >
          <Table size="small" aria-label="Transaction history" sx={{ "& th, & td": { whiteSpace: "nowrap" } }}>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Ordered as</TableCell>
                <TableCell align="right">New balance</TableCell>
                <TableCell>From / to</TableCell>
                <TableCell>Description</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {transactions.map((transaction) => {
                const credit = transaction.type === "credit";
                return (
                  <TableRow key={transaction.id}>
                    <TableCell>{formatDateTime(transaction.date)}</TableCell>
                    <TableCell>
                      <Chip
                        label={credit ? "Credit" : "Debit"}
                        color={credit ? "success" : "error"}
                        variant="outlined"
                        size="small"
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ color: credit ? "success.main" : "error.main" }}>
                      {credit ? "+" : "-"}
                      {formatMoney(transaction.amount, account.currency)}
                    </TableCell>
                    <TableCell>
                      {transaction.exchange
                        ? `${formatMoney(transaction.exchange.amount, transaction.exchange.currency)} (${formatRate(transaction.exchange.rate, transaction.exchange.currency, account.currency)})`
                        : "—"}
                    </TableCell>
                    <TableCell align="right">{formatMoney(transaction.balanceAfter, account.currency)}</TableCell>
                    <TableCell>{transaction.counterparty ?? "—"}</TableCell>
                    <TableCell>{transaction.label}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </section>
  );
}
