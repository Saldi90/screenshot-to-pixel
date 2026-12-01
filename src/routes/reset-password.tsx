import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Atur ulang kata sandi — Gesit Digital Studio" },
      { name: "description", content: "Buat kata sandi baru untuk akun Owner." },
      { property: "og:title", content: "Atur ulang kata sandi — Gesit Digital Studio" },
      { property: "og:description", content: "Buat kata sandi baru untuk akun Owner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Kata sandi diperbarui.");
    await navigate({ to: "/dashboard", replace: true });
  }
  return (
    <div className="dark grid min-h-screen place-items-center bg-background px-4 text-foreground">
      <form onSubmit={onSubmit} className="grid w-full max-w-sm gap-3 rounded-2xl border bg-card p-6">
        <h1 className="text-lg font-bold">Kata sandi baru</h1>
        <div className="grid gap-1.5">
          <Label htmlFor="pw">Kata sandi</Label>
          <Input id="pw" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </div>
        <Button type="submit" disabled={busy}>Simpan</Button>
      </form>
    </div>
  );
}
