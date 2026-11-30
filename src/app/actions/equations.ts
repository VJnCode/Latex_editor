"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { equationId, equationInput, equationPatch, revisionVersion } from "@/lib/validation";
import { NotFoundError, type EquationDTO, type RevisionDTO } from "@/server/equations";
import { logger } from "@/server/logger";
import { equationsRepo } from "@/server/repositories";
import { getCurrentUser } from "@/server/session";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: "UNAUTHORIZED" | "VALIDATION" | "NOT_FOUND" | "SERVER" };

async function run<T>(name: string, fn: (userId: string) => Promise<T>): Promise<ActionResult<T>> {
  // Every action re-authenticates: render-time gating is not a security boundary.
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please sign in to continue.", code: "UNAUTHORIZED" };
  try {
    return { ok: true, data: await fn(user.id) };
  } catch (err) {
    if (err instanceof z.ZodError)
      return { ok: false, error: err.issues[0]?.message ?? "Invalid input", code: "VALIDATION" };
    if (err instanceof NotFoundError) return { ok: false, error: err.message, code: "NOT_FOUND" };
    logger.error(`Server action ${name} failed`, { err, userId: user.id });
    return { ok: false, error: "Something went wrong. Please try again.", code: "SERVER" };
  }
}

export async function createEquationAction(input: unknown): Promise<ActionResult<EquationDTO>> {
  return run("createEquation", async (userId) => {
    const created = await equationsRepo().create(userId, equationInput.parse(input));
    revalidatePath("/library");
    return created;
  });
}

export async function updateEquationAction(
  id: unknown,
  patch: unknown,
): Promise<ActionResult<EquationDTO>> {
  return run("updateEquation", async (userId) => {
    const updated = await equationsRepo().update(
      userId,
      equationId.parse(id),
      equationPatch.parse(patch),
    );
    revalidatePath("/library");
    return updated;
  });
}

export async function deleteEquationAction(id: unknown): Promise<ActionResult> {
  return run("deleteEquation", async (userId) => {
    await equationsRepo().remove(userId, equationId.parse(id));
    revalidatePath("/library");
  });
}

export async function listRevisionsAction(id: unknown): Promise<ActionResult<RevisionDTO[]>> {
  return run("listRevisions", (userId) =>
    equationsRepo().listRevisions(userId, equationId.parse(id)),
  );
}

export async function restoreRevisionAction(
  id: unknown,
  version: unknown,
): Promise<ActionResult<EquationDTO>> {
  return run("restoreRevision", async (userId) => {
    const restored = await equationsRepo().restoreRevision(
      userId,
      equationId.parse(id),
      revisionVersion.parse(version),
    );
    revalidatePath("/library");
    return restored;
  });
}
