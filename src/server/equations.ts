import { and, desc, eq, ilike, lt, or, sql, type SQL } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { Database } from "@/server/db/client";
import {
  equationRevisions,
  equations,
  users,
  type Equation,
  type EquationRevision,
} from "@/server/db/schema";
import type { EquationInput, EquationPatch } from "@/lib/validation";

/** Public data-transfer object. Shaped for clients — never expose raw rows. */
export interface EquationDTO {
  id: string;
  title: string;
  latex: string;
  displayMode: boolean;
  visibility: "private" | "public";
  createdAt: string;
  updatedAt: string;
}

export interface PublicEquationDTO extends EquationDTO {
  author: { name: string; image: string | null };
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

export function toDTO(row: Equation): EquationDTO {
  return {
    id: row.id,
    title: row.title,
    latex: row.latex,
    displayMode: row.displayMode,
    visibility: row.visibility,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// Opaque keyset-pagination cursor: base64url("<updatedAt ISO>|<id>")
export function encodeCursor(row: Pick<EquationDTO, "updatedAt" | "id">): string {
  return Buffer.from(`${row.updatedAt}|${row.id}`).toString("base64url");
}

export function decodeCursor(cursor: string): { updatedAt: Date; id: string } | null {
  try {
    const [iso, id] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
    const updatedAt = new Date(iso);
    if (!id || Number.isNaN(updatedAt.getTime())) return null;
    return { updatedAt, id };
  } catch {
    return null;
  }
}

export interface RevisionDTO {
  id: string;
  version: number;
  title: string;
  latex: string;
  displayMode: boolean;
  message: string | null;
  createdAt: string;
}

/** Revisions kept per equation; the oldest are pruned beyond this. */
export const MAX_REVISIONS = 100;

function toRevisionDTO(row: EquationRevision): RevisionDTO {
  return {
    id: row.id,
    version: row.version,
    title: row.title,
    latex: row.latex,
    displayMode: row.displayMode,
    message: row.message,
    createdAt: row.createdAt.toISOString(),
  };
}

type Content = Pick<Equation, "title" | "latex" | "displayMode">;
const contentChanged = (a: Content, b: Content) =>
  a.title !== b.title || a.latex !== b.latex || a.displayMode !== b.displayMode;

async function pruneRevisions(db: Pick<Database, "execute">, equationId: string) {
  await db.execute(sql`
    delete from ${equationRevisions}
    where ${equationRevisions.equationId} = ${equationId}
      and ${equationRevisions.version} <= (
        select max(${equationRevisions.version}) - ${MAX_REVISIONS}
        from ${equationRevisions}
        where ${equationRevisions.equationId} = ${equationId}
      )`);
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/**
 * Equation repository. Every owner-scoped method takes the *authenticated* user id
 * as its first argument — callers must derive it from the session, never from input.
 */
export function createEquationRepository(db: Database) {
  const ownedBy = (userId: string, id: string) =>
    and(eq(equations.id, id), eq(equations.userId, userId));

  const repo = {
    async list(
      userId: string,
      query: { q?: string; limit: number; cursor?: string },
    ): Promise<Page<EquationDTO>> {
      const filters: (SQL | undefined)[] = [eq(equations.userId, userId)];
      if (query.q) filters.push(ilike(equations.title, `%${escapeLike(query.q)}%`));
      if (query.cursor) {
        const c = decodeCursor(query.cursor);
        if (c) {
          filters.push(
            or(
              lt(equations.updatedAt, c.updatedAt),
              and(eq(equations.updatedAt, c.updatedAt), lt(equations.id, c.id)),
            ),
          );
        }
      }
      const rows = await db
        .select()
        .from(equations)
        .where(and(...filters))
        .orderBy(desc(equations.updatedAt), desc(equations.id))
        .limit(query.limit + 1);

      const items = rows.slice(0, query.limit).map(toDTO);
      const nextCursor = rows.length > query.limit ? encodeCursor(items[items.length - 1]) : null;
      return { items, nextCursor };
    },

    async get(userId: string, id: string): Promise<EquationDTO> {
      const [row] = await db.select().from(equations).where(ownedBy(userId, id)).limit(1);
      if (!row) throw new NotFoundError("Equation not found");
      return toDTO(row);
    },

    /** Public read — only returns equations their owner explicitly published. */
    async getPublic(id: string): Promise<PublicEquationDTO | null> {
      const [row] = await db
        .select({ equation: equations, authorName: users.name, authorImage: users.image })
        .from(equations)
        .innerJoin(users, eq(users.id, equations.userId))
        .where(and(eq(equations.id, id), eq(equations.visibility, "public")))
        .limit(1);
      if (!row) return null;
      return { ...toDTO(row.equation), author: { name: row.authorName, image: row.authorImage } };
    },

    async create(userId: string, input: EquationInput): Promise<EquationDTO> {
      return db.transaction(async (tx) => {
        const [row] = await tx
          .insert(equations)
          .values({ id: nanoid(12), userId, ...input })
          .returning();
        await tx.insert(equationRevisions).values({
          id: nanoid(12),
          equationId: row.id,
          version: 1,
          title: row.title,
          latex: row.latex,
          displayMode: row.displayMode,
          message: "Created",
          createdAt: row.createdAt,
        });
        return toDTO(row);
      });
    },

    /**
     * Applies a patch. When the content (title, LaTeX or display mode) actually changes,
     * a new revision is recorded in the same transaction. Visibility-only changes and
     * no-op saves don't add history.
     */
    async update(
      userId: string,
      id: string,
      patch: EquationPatch,
      opts: { message?: string } = {},
    ): Promise<EquationDTO> {
      return db.transaction(async (tx) => {
        // Row lock serialises concurrent saves so version numbers never collide.
        const [current] = await tx
          .select()
          .from(equations)
          .where(ownedBy(userId, id))
          .for("update")
          .limit(1);
        if (!current) throw new NotFoundError("Equation not found");

        const [row] = await tx
          .update(equations)
          .set({ ...patch, updatedAt: new Date() })
          .where(eq(equations.id, id))
          .returning();

        if (contentChanged(current, row)) {
          const [{ next }] = await tx
            .select({ next: sql<number>`coalesce(max(${equationRevisions.version}), 0) + 1` })
            .from(equationRevisions)
            .where(eq(equationRevisions.equationId, id));
          await tx.insert(equationRevisions).values({
            id: nanoid(12),
            equationId: id,
            version: Number(next),
            title: row.title,
            latex: row.latex,
            displayMode: row.displayMode,
            message: opts.message ?? null,
            createdAt: row.updatedAt,
          });
          await pruneRevisions(tx, id);
        }
        return toDTO(row);
      });
    },

    /** Newest-first revision history of an equation the user owns. */
    async listRevisions(userId: string, id: string): Promise<RevisionDTO[]> {
      const [owned] = await db
        .select({ id: equations.id })
        .from(equations)
        .where(ownedBy(userId, id))
        .limit(1);
      if (!owned) throw new NotFoundError("Equation not found");
      const rows = await db
        .select()
        .from(equationRevisions)
        .where(eq(equationRevisions.equationId, id))
        .orderBy(desc(equationRevisions.version))
        .limit(MAX_REVISIONS);
      return rows.map(toRevisionDTO);
    },

    /** Restores an old version by writing it as a new revision (history is never rewritten). */
    async restoreRevision(userId: string, id: string, version: number): Promise<EquationDTO> {
      const [rev] = await db
        .select({ r: equationRevisions })
        .from(equationRevisions)
        .innerJoin(equations, eq(equations.id, equationRevisions.equationId))
        .where(and(ownedBy(userId, id), eq(equationRevisions.version, version)))
        .limit(1);
      if (!rev) throw new NotFoundError("Version not found");
      return repo.update(
        userId,
        id,
        { title: rev.r.title, latex: rev.r.latex, displayMode: rev.r.displayMode },
        { message: `Restored from version ${version}` },
      );
    },

    async remove(userId: string, id: string): Promise<void> {
      const deleted = await db
        .delete(equations)
        .where(ownedBy(userId, id))
        .returning({ id: equations.id });
      if (deleted.length === 0) throw new NotFoundError("Equation not found");
    },
  };
  return repo;
}

export type EquationRepository = ReturnType<typeof createEquationRepository>;
