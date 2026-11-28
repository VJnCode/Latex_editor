import { equationId, equationPatch } from "@/lib/validation";
import { authedRoute, readJson } from "@/server/http";
import { equationsRepo } from "@/server/repositories";

type Ctx = RouteContext<"/api/v1/equations/[id]">;

const idFrom = async (ctx: Ctx) => equationId.parse((await ctx.params).id);

/** GET /api/v1/equations/:id */
export const GET = authedRoute<Ctx>(async (_req, ctx, { user }) => {
  return Response.json(await equationsRepo().get(user.id, await idFrom(ctx)));
});

/** PATCH /api/v1/equations/:id — partial update. */
export const PATCH = authedRoute<Ctx>(async (req, ctx, { user }) => {
  const id = await idFrom(ctx);
  const patch = equationPatch.parse(await readJson(req));
  return Response.json(await equationsRepo().update(user.id, id, patch));
});

/** DELETE /api/v1/equations/:id */
export const DELETE = authedRoute<Ctx>(async (_req, ctx, { user }) => {
  await equationsRepo().remove(user.id, await idFrom(ctx));
  return new Response(null, { status: 204 });
});
