import { z } from "zod";
import { NAME_MAX_LENGTH, OWNER_ID_PATTERN } from "@/domain/account";
import { CURRENCIES } from "@/domain/currency";

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(NAME_MAX_LENGTH, `${label} must be at most ${NAME_MAX_LENGTH} characters`);

/**
 * Shape and format of what the account form submits. Rules that depend on the
 * other accounts (one account per owner and currency) are checked by the domain when saving.
 */
export const accountSchema = z.object({
  ownerId: z.string().min(1, "Owner ID is required").regex(OWNER_ID_PATTERN, "Owner ID must be a nine-digit number"),
  firstName: name("First name"),
  lastName: name("Last name"),
  currency: z.enum(CURRENCIES, "Currency is required"),
  balance: z.int().min(0),
});

export type AccountFormValues = z.infer<typeof accountSchema>;
