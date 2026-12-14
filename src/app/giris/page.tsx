import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <section className="wrap">
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </section>
  );
}
