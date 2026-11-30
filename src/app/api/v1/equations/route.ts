import { equationInput, listQuery } from "@/lib/validation";
import { authedRoute, readJson } from "@/server/http";
import { equationsRepo } from "@/server/repositories";

/** GET /api/v1/equations?q=&limit=&cursor= — list the caller's equations (keyset paginated). */
export const GET = authedRoute(async (req, _ctx, { user }) => {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const query = listQuery.parse(params);
  return Response.json(await equationsRepo().list(user.id, query));
});

/** POST /api/v1/equations — create an equation. */
export const POST = authedRoute(
  async (req, _ctx, { user }) => {
    const input = equationInput.parse(await readJson(req));
    const created = await equationsRepo().create(user.id, input);
    return Response.json(created, {
      status: 201,
      headers: { Location: `/api/v1/equations/${created.id}` },
    });
  },
  { limit: 30, bucket: "write" },
);
