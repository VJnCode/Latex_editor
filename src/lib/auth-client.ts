"use client";

import { createAuthClient } from "better-auth/react";

/** Browser auth client — talks to /api/auth on the same origin. */
export const authClient = createAuthClient();

export const { useSession, signIn, signUp, signOut } = authClient;
