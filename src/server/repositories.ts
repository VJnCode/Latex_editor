import "server-only";
import { getDb } from "@/server/db";
import { createEquationRepository } from "@/server/equations";

export const equationsRepo = () => createEquationRepository(getDb());
