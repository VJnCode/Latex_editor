import { z } from "zod";

export const LATEX_MAX_LENGTH = 10_000;
export const TITLE_MAX_LENGTH = 120;

/** Equation IDs are 12-char nanoids (URL-safe alphabet). */
export const equationId = z.string().regex(/^[A-Za-z0-9_-]{12}$/, "Invalid equation id");

const fields = {
  title: z.string().trim().min(1, "Title is required").max(TITLE_MAX_LENGTH),
  latex: z
    .string()
    .max(LATEX_MAX_LENGTH, `LaTeX must be at most ${LATEX_MAX_LENGTH} characters`)
    .refine((s) => s.trim().length > 0, "LaTeX cannot be empty"),
  displayMode: z.boolean(),
  visibility: z.enum(["private", "public"]),
};

export const equationInput = z.object({
  ...fields,
  displayMode: fields.displayMode.default(true),
  visibility: fields.visibility.default("private"),
});

/**
 * Partial update. Built from the raw fields (no defaults) — otherwise a PATCH of
 * `{ title }` would silently reset `visibility` and `displayMode` to their defaults.
 */
export const equationPatch = z
  .object(fields)
  .partial()
  .strict()
  .refine((p) => Object.keys(p).length > 0, "At least one field must be provided");

/** Revision numbers start at 1. */
export const revisionVersion = z.coerce.number().int().min(1).max(2_147_483_647);

export const listQuery = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => v || undefined),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  cursor: z.string().max(200).optional(),
});

export type EquationInput = z.infer<typeof equationInput>;
export type EquationPatch = z.infer<typeof equationPatch>;
export type ListQuery = z.infer<typeof listQuery>;
