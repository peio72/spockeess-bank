import { z } from "zod";
import { LABEL_MAX_LENGTH } from "@/domain/bank";
import { CURRENCIES } from "@/domain/currency";

/**
 * Shape of what the transfer form submits. Rules that depend on the accounts
 * (enough funds, two different accounts) are checked by the domain.
 */
export const transferSchema = z.object({
  amount: z.int().min(1, "Amount must be greater than zero"),
  currency: z.enum(CURRENCIES),
  fromId: z.string("From account is required").min(1, "From account is required"),
  toId: z.string("To account is required").min(1, "To account is required"),
  label: z.string().trim().max(LABEL_MAX_LENGTH, `Description must be at most ${LABEL_MAX_LENGTH} characters`),
});

export type TransferFormValues = z.infer<typeof transferSchema>;
