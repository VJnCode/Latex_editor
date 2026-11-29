import { describe, expect, it } from "vitest";
import { deploymentOrigins, siteUrl } from "./site";

describe("siteUrl", () => {
  it("prefers an explicit NEXT_PUBLIC_APP_URL and strips trailing slashes", () => {
    expect(siteUrl({ NEXT_PUBLIC_APP_URL: "https://equa.dev/", VERCEL_URL: "x.vercel.app" })).toBe(
      "https://equa.dev",
    );
  });

  it("uses the production domain on Vercel production", () => {
    expect(
      siteUrl({
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "equa.vercel.app",
        VERCEL_URL: "equa-abc123.vercel.app",
      }),
    ).toBe("https://equa.vercel.app");
  });

  it("uses the deployment URL on previews", () => {
    expect(
      siteUrl({
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "equa.vercel.app",
        VERCEL_URL: "equa-git-feat.vercel.app",
      }),
    ).toBe("https://equa-git-feat.vercel.app");
  });

  it("falls back to localhost", () => {
    expect(siteUrl({})).toBe("http://localhost:3000");
  });
});

describe("deploymentOrigins", () => {
  it("lists every unique Vercel origin", () => {
    expect(
      deploymentOrigins({
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "equa.vercel.app",
        VERCEL_BRANCH_URL: "equa-git-feat.vercel.app",
        VERCEL_URL: "equa-abc.vercel.app",
      }),
    ).toEqual([
      "https://equa-abc.vercel.app",
      "https://equa.vercel.app",
      "https://equa-git-feat.vercel.app",
    ]);
  });
});
