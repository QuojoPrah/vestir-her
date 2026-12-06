import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell eyebrow="Join Vestir Her" title="Create an account" intro="Save addresses, follow your orders and keep a wishlist of the dresses you love.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
