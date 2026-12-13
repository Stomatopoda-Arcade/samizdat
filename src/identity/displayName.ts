import { z } from 'zod';

export const DISPLAY_NAME_MAX = 32;

export const DISPLAY_NAME_MESSAGES = {
  required: 'A name is required.',
  tooLong: `Names can be at most ${DISPLAY_NAME_MAX} characters.`,
} as const;

/** Trims, then requires 1–32 characters (counted as Unicode code points). */
export const displayNameSchema = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => value.length > 0, { message: DISPLAY_NAME_MESSAGES.required })
  .refine((value) => Array.from(value).length <= DISPLAY_NAME_MAX, {
    message: DISPLAY_NAME_MESSAGES.tooLong,
  });

export class DisplayNameError extends Error {
  override name = 'DisplayNameError';
}

export type DisplayNameResult = { ok: true; value: string } | { ok: false; error: string };

export function validateDisplayName(input: string): DisplayNameResult {
  const result = displayNameSchema.safeParse(input);
  return result.success
    ? { ok: true, value: result.data }
    : { ok: false, error: result.error.issues[0]?.message ?? DISPLAY_NAME_MESSAGES.required };
}

/** Returns the normalized name or throws DisplayNameError with a user-facing message. */
export function parseDisplayName(input: string): string {
  const result = validateDisplayName(input);
  if (!result.ok) throw new DisplayNameError(result.error);
  return result.value;
}
