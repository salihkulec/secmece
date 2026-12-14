"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("next") ?? "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErr("");
    try {
      await api(`/api/auth/${mode}`, { username: f.get("username"), password: f.get("password") });
      router.push(next);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <form className="auth" onSubmit={submit}>
      <h2 className="title">{mode === "login" ? "Giriş yap" : "Kayıt ol"}</h2>
      {mode === "register" && <p className="muted" style={{ margin: 0 }}>Kayıt olarak kendi turnuvalarını oluşturabilirsin.</p>}
      <label>
        Kullanıcı adı
        <input name="username" autoComplete="username" required minLength={3} maxLength={20} />
      </label>
      <label>
        Şifre
        <input
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={mode === "register" ? 8 : 1}
        />
      </label>
      <p className="err" role="alert">
        {err}
      </p>
      <button className="go" disabled={busy}>
        {mode === "login" ? "Giriş yap" : "Hesap oluştur"}
      </button>
      <p className="muted" style={{ margin: 0 }}>
        {mode === "login" ? (
          <>
            Hesabın yok mu? <Link href={`/kayit?next=${encodeURIComponent(next)}`}>Kayıt ol</Link>
          </>
        ) : (
          <>
            Zaten hesabın var mı? <Link href={`/giris?next=${encodeURIComponent(next)}`}>Giriş yap</Link>
          </>
        )}
      </p>
    </form>
  );
}
