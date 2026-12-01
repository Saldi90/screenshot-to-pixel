import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GdsMark } from "@/components/gds/logo";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk — Gesit Digital Studio" },
      { name: "description", content: "Masuk sebagai Owner Gesit Digital Studio." },
      { property: "og:title", content: "Masuk — Gesit Digital Studio" },
      { property: "og:description", content: "Masuk sebagai Owner Gesit Digital Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (data.session) await navigate({ to: "/dashboard", replace: true });
        else toast.success("Cek email Anda untuk konfirmasi akun, lalu masuk.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success("Tautan atur ulang kata sandi sudah dikirim ke email Anda.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memproses permintaan.");
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) {
      toast.error("Gagal masuk. Coba lagi.");
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="dark grid min-h-screen place-items-center bg-background bg-hero-glow px-4 text-foreground">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-glow">
        <div className="mb-6 flex items-center gap-3">
          <GdsMark className="size-10" />
          <div>
            <p className="font-bold">Gesit Digital Studio</p>
            <p className="text-xs text-muted-foreground">
              {mode === "signup" ? "Daftar akun Owner" : mode === "forgot" ? "Atur ulang kata sandi" : "Masuk sebagai Owner"}
            </p>
          </div>
        </div>
        {mode !== "forgot" ? (
          <div className="grid gap-2">
            <Button type="button" variant="outline" onClick={() => void social("google")}>
              <GoogleLogo /> Continue with Google
            </Button>
            <Button type="button" variant="outline" onClick={() => void social("lovable")}>
              <LovableMark /> Continue with Lovable
            </Button>
            <div className="my-2 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" /> atau email <div className="h-px flex-1 bg-border" />
            </div>
          </div>
        ) : null}
        <form onSubmit={onSubmit} className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          {mode !== "forgot" ? (
            <div className="grid gap-1.5">
              <Label htmlFor="password">Kata sandi</Label>
              <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
            </div>
          ) : null}
          <Button type="submit" disabled={busy}>
            {mode === "signin" ? "Masuk" : mode === "signup" ? "Daftar" : "Kirim tautan"}
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs">
          {mode === "signin" ? (
            <>
              <button type="button" className="text-primary hover:underline" onClick={() => setMode("signup")}>Belum punya akun? Daftar</button>
              <button type="button" className="text-muted-foreground hover:underline" onClick={() => setMode("forgot")}>Lupa kata sandi?</button>
            </>
          ) : (
            <button type="button" className="text-primary hover:underline" onClick={() => setMode("signin")}>Kembali ke Masuk</button>
          )}
        </div>
        <p className="mt-5 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          Akun pertama yang terdaftar otomatis menjadi Owner. Akun lain tidak mendapat akses ke data perusahaan.
        </p>
      </div>
    </div>
  );
}
