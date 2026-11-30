import { equationId, revisionVersion } from "@/lib/validation";
import { authedRoute } from "@/server/http";
import { equationsRepo } from "@/server/repositories";

type Ctx = RouteContext<"/api/v1/equations/[id]/revisions/[version]/restore">;

/** POST /api/v1/equations/:id/revisions/:version/restore — restores as a new revision. */
export const POST = authedRoute<Ctx>(
  async (_req, ctx, { user }) => {
    const params = await ctx.params;
    const restored = await equationsRepo().restoreRevision(
      user.id,
      equationId.parse(params.id),
      revisionVersion.parse(params.version),
    );
    return Response.json(restored);
  },
  { limit: 30, bucket: "write" },
);
