import { AccountNotFound } from "@/components/accounts/AccountNotFound";

// The id in the URL matches no account: a stale link, or an account deleted since.
export default function NotFound() {
  return <AccountNotFound />;
}
