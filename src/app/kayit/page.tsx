import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <section className="wrap">
      <Suspense>
        <AuthForm mode="register" />
      </Suspense>
    </section>
  );
}
