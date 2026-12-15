import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Alert from "@mui/material/Alert";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeading } from "@/components/ui/PageHeading";
import { ROUTES } from "@/routes";

/** Shown when the id in the URL matches no account: a stale link, or an account deleted since. */
export function AccountNotFound() {
  return (
    <>
      <PageHeading>Account not found</PageHeading>
      <Alert severity="warning" sx={{ mb: 3 }}>
        This account does not exist. It may have been deleted.
      </Alert>
      <LinkButton href={ROUTES.accounts} startIcon={<ArrowBackIcon />}>
        Back to the accounts
      </LinkButton>
    </>
  );
}
