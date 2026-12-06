import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm, ResetNotice } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell eyebrow="Your account" title="Sign in" intro="Track orders, save your favourite dresses and check out faster.">
      <Suspense>
        <div className="space-y-5">
          <ResetNotice />
          <LoginForm />
        </div>
      </Suspense>
    </AuthShell>
  );
}
