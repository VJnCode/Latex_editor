import { equationId } from "@/lib/validation";
import { authedRoute } from "@/server/http";
import { equationsRepo } from "@/server/repositories";

type Ctx = RouteContext<"/api/v1/equations/[id]/revisions">;

/** GET /api/v1/equations/:id/revisions — newest first. */
export const GET = authedRoute<Ctx>(async (_req, ctx, { user }) => {
  const id = equationId.parse((await ctx.params).id);
  return Response.json({ items: await equationsRepo().listRevisions(user.id, id) });
});
