import { and, desc, eq, ilike, lt, or, type SQL } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { Database } from "@/server/db/client";
import { equations, users, type Equation } from "@/server/db/schema";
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

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/**
 * Equation repository. Every owner-scoped method takes the *authenticated* user id
 * as its first argument — callers must derive it from the session, never from input.
 */
export function createEquationRepository(db: Database) {
  const ownedBy = (userId: string, id: string) =>
    and(eq(equations.id, id), eq(equations.userId, userId));

  return {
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
      const [row] = await db
        .insert(equations)
        .values({ id: nanoid(12), userId, ...input })
        .returning();
      return toDTO(row);
    },

    async update(userId: string, id: string, patch: EquationPatch): Promise<EquationDTO> {
      const [row] = await db
        .update(equations)
        .set({ ...patch, updatedAt: new Date() })
        .where(ownedBy(userId, id))
        .returning();
      if (!row) throw new NotFoundError("Equation not found");
      return toDTO(row);
    },

    async remove(userId: string, id: string): Promise<void> {
      const deleted = await db
        .delete(equations)
        .where(ownedBy(userId, id))
        .returning({ id: equations.id });
      if (deleted.length === 0) throw new NotFoundError("Equation not found");
    },
  };
}

export type EquationRepository = ReturnType<typeof createEquationRepository>;
