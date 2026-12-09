import { z } from "zod";
import { actorSchema, idSchema } from "./common";

/** Google's stable account id (the OpenID `sub`): digits only, up to 255 characters. */
const GOOGLE_ACCOUNT_ID = z.string().regex(/^\d{1,255}$/, "must be a Google account id");

/** What Google sends back to the callback; `error` replaces `code` when the admin cancels. */
export const googleCallbackQuerySchema = z.object({
  code: z.string().min(1).max(2000).optional(),
  state: z.string().min(1).max(200).optional(),
  error: z.string().max(100).optional(),
  // Echoed back by Google; space-separated. Not trusted: the token response says what was really granted.
  scope: z.string().max(2000).optional(),
});
export type GoogleCallbackQuery = z.infer<typeof googleCallbackQuerySchema>;

/** Google's token response (POST oauth2.googleapis.com/token). Only the fields the app keeps are checked. */
export const googleTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  // Seconds; Google gives 3599 today.
  expires_in: z.number().int().positive(),
  // Only on the first exchange (prompt=consent makes every connect a first one), never on a refresh.
  refresh_token: z.string().min(1).optional(),
  scope: z.string().min(1),
});
export type GoogleTokenResponse = z.infer<typeof googleTokenResponseSchema>;

/** Who the connected account is (openidconnect.googleapis.com/v1/userinfo). */
export const googleUserInfoSchema = z.object({
  sub: GOOGLE_ACCOUNT_ID,
  email: z.email().max(320),
  email_verified: z.boolean().optional(),
});
export type GoogleUserInfo = z.infer<typeof googleUserInfoSchema>;

/** A connected Google account, as the app shows it. Tokens never leave the server repository. */
export const googleConnectionSchema = z.object({
  id: idSchema,
  google_account_id: GOOGLE_ACCOUNT_ID,
  email: z.email().max(320),
  scope: z.string().min(1),
  connected_by: idSchema,
  connected_at: z.date(),
  created_at: z.date(),
  updated_at: z.date(),
  updated_by: actorSchema,
});
export type GoogleConnection = z.infer<typeof googleConnectionSchema>;
