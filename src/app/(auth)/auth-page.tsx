import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirect } from "@/lib/safe-redirect";
import { oauthProviders } from "@/server/env";
import { getCurrentUser } from "@/server/session";

/** Shared server logic for the sign-in and sign-up routes. */
export async function AuthPage({
  mode,
  searchParams,
}: {
  mode: "sign-in" | "sign-up";
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection(); // OAuth availability is runtime config, not build-time.
  const sp = await searchParams;
  const next = safeRedirect(typeof sp.next === "string" ? sp.next : null);

  if (await getCurrentUser()) redirect(next as never);

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <AuthForm mode={mode} next={next} providers={oauthProviders()} />
    </div>
  );
}
