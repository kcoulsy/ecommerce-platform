import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import { SignInForm, SignUpForm } from "@/modules/auth";
import { safeRedirectPath } from "@/modules/account";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  beforeLoad: async ({ search }) => {
    const session = await authClient.getSession().catch(() => ({ data: null }));
    if (session.data) {
      throw redirect({ to: safeRedirectPath(search.redirect) });
    }
  },
  component: RouteComponent,
});

function RouteComponent() {
  const [showSignIn, setShowSignIn] = useState(true);

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[1fr_28rem] lg:px-8">
      <section className="flex min-h-[28rem] flex-col justify-center border border-border bg-secondary/30 p-8 lg:p-12">
        <p className="text-sm uppercase tracking-wide text-muted-foreground">ECOMMERCE Account</p>
        <h1 className="mt-4 max-w-xl text-3xl font-medium lg:text-5xl">
          Your home for orders, wishlists, and saved delivery details.
        </h1>
        <p className="mt-5 max-w-lg text-muted-foreground">
          Sign in once and keep the whole storefront in reach, from product saves to order
          tracking.
        </p>
      </section>
      {showSignIn ? (
        <SignInForm onSwitchToSignUp={() => setShowSignIn(false)} />
      ) : (
        <SignUpForm onSwitchToSignIn={() => setShowSignIn(true)} />
      )}
    </main>
  );
}
