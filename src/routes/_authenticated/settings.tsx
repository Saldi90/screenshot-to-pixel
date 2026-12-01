import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/gds/page-header";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/gds/queries";
import { estimatePlanCost } from "@/lib/gds/logic";
import { formatIdr } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Pengaturan", "Onboarding perusahaan, brand, anggaran, dan aturan kerja."),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery()),
  component: SettingsPage,
});

function SettingsPage() {
  const { data } = useSuspenseQuery(settingsQuery());
  return <SettingsForm key={data.updated_at} settings={data} />;
}

const textFields = [
  ["brand_name", "Nama brand / bisnis yang dipromosikan"],
  ["brand_description", "Deskripsi brand"],
  ["products", "Produk atau topik konten"],
  ["audience", "Target audiens"],
  ["platforms", "Platform (Instagram, TikTok, YouTube, …)"],
  ["communication_style", "Gaya komunikasi brand"],
  ["brand_colors", "Warna brand"],
  ["brand_fonts", "Font brand"],
  ["logo_url", "URL logo"],
  ["goals", "Target perusahaan saat ini"],
] as const;

type TextKey = (typeof textFields)[number][0] | "vision" | "mission" | "culture" | "universal_prompt" | "company_name" | "slogan";

function SettingsForm({ settings }: { settings: Tables<"company_settings"> }) {
  const qc = useQueryClient();
  const num = (v: number | null) => (v === null ? "" : String(v));
  const [t, setT] = useState<Record<TextKey, string>>({
    company_name: settings.company_name,
    slogan: settings.slogan,
    vision: settings.vision ?? "",
    mission: settings.mission ?? "",
    culture: settings.culture ?? "",
    universal_prompt: settings.universal_prompt,
    brand_name: settings.brand_name ?? "",
    brand_description: settings.brand_description ?? "",
    products: settings.products ?? "",
    audience: settings.audience ?? "",
    platforms: settings.platforms ?? "",
    communication_style: settings.communication_style ?? "",
    brand_colors: settings.brand_colors ?? "",
    brand_fonts: settings.brand_fonts ?? "",
    logo_url: settings.logo_url ?? "",
    goals: settings.goals ?? "",
  });
  const [n, setN] = useState({
    monthly_budget_idr: num(settings.monthly_budget_idr),
    approval_threshold_idr: num(settings.approval_threshold_idr),
    cost_per_1k_tokens_idr: num(settings.cost_per_1k_tokens_idr),
    est_tokens_per_step: String(settings.est_tokens_per_step),
    max_attempts: String(settings.max_attempts),
    max_revisions: String(settings.max_revisions),
    max_tasks_per_plan: String(settings.max_tasks_per_plan),
  });

  const parse = (v: string) => (v.trim() === "" ? null : Number(v.replace(/[^\d.]/g, "")));
  const rate = parse(n.cost_per_1k_tokens_idr);
  const example = estimatePlanCost(5, Number(n.est_tokens_per_step) || 4000, rate);

  const save = useMutation({
    mutationFn: async () => {
      const ints = {
        est_tokens_per_step: Math.max(500, Math.round(Number(n.est_tokens_per_step) || 4000)),
        max_attempts: Math.min(10, Math.max(1, Math.round(Number(n.max_attempts) || 3))),
        max_revisions: Math.min(5, Math.max(0, Math.round(Number(n.max_revisions) || 0))),
        max_tasks_per_plan: Math.min(25, Math.max(1, Math.round(Number(n.max_tasks_per_plan) || 10))),
      };
      const nullable = (k: TextKey) => (t[k].trim() === "" ? null : t[k].trim());
      const { error } = await supabase
        .from("company_settings")
        .update({
          company_name: t.company_name.trim() || "Gesit Digital Studio",
          slogan: t.slogan.trim(),
          vision: nullable("vision"),
          mission: nullable("mission"),
          culture: nullable("culture"),
          universal_prompt: t.universal_prompt,
          brand_name: nullable("brand_name"),
          brand_description: nullable("brand_description"),
          products: nullable("products"),
          audience: nullable("audience"),
          platforms: nullable("platforms"),
          communication_style: nullable("communication_style"),
          brand_colors: nullable("brand_colors"),
          brand_fonts: nullable("brand_fonts"),
          logo_url: nullable("logo_url"),
          goals: nullable("goals"),
          monthly_budget_idr: parse(n.monthly_budget_idr),
          approval_threshold_idr: parse(n.approval_threshold_idr),
          cost_per_1k_tokens_idr: parse(n.cost_per_1k_tokens_idr),
          ...ints,
          onboarding_completed: parse(n.monthly_budget_idr) !== null && parse(n.cost_per_1k_tokens_idr) !== null,
        })
        .eq("id", 1);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Pengaturan disimpan."); void qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Pengaturan & Onboarding"
        description="Isi data sesuai kondisi nyata. Kolom kosong tidak akan dikarang oleh staf AI."
        actions={<Button onClick={() => save.mutate()} disabled={save.isPending}><Save /> Simpan</Button>}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Anggaran & kontrol biaya</h2>
          <p className="text-xs text-muted-foreground">Panggilan AI berbayar hanya berjalan bila anggaran bulanan dan tarif biaya terisi, dan setiap langkah masih muat dalam sisa anggaran.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="budget" label="Anggaran bulanan (Rp)" value={n.monthly_budget_idr} onChange={(v) => setN({ ...n, monthly_budget_idr: v })} />
            <Field id="threshold" label="Batas persetujuan per proyek (Rp)" value={n.approval_threshold_idr} onChange={(v) => setN({ ...n, approval_threshold_idr: v })} hint="Kosongkan = tanpa persetujuan" />
            <Field id="rate" label="Tarif biaya AI per 1.000 token (Rp)" value={n.cost_per_1k_tokens_idr} onChange={(v) => setN({ ...n, cost_per_1k_tokens_idr: v })} hint="Dipakai untuk mencatat & membatasi biaya" />
            <Field id="tokens" label="Estimasi token per langkah" value={n.est_tokens_per_step} onChange={(v) => setN({ ...n, est_tokens_per_step: v })} />
          </div>
          <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Contoh estimasi proyek dengan 5 tugas siap kerja (5 eksekusi + 5 QC + 1 laporan): {rate ? formatIdr(example) : "isi tarif biaya untuk melihat estimasi"}.
          </p>
          <h2 className="pt-2 font-semibold">Aturan kerja worker</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field id="attempts" label="Maks. percobaan" value={n.max_attempts} onChange={(v) => setN({ ...n, max_attempts: v })} />
            <Field id="revisions" label="Maks. revisi QC" value={n.max_revisions} onChange={(v) => setN({ ...n, max_revisions: v })} />
            <Field id="maxtasks" label="Maks. tugas per rencana" value={n.max_tasks_per_plan} onChange={(v) => setN({ ...n, max_tasks_per_plan: v })} />
          </div>
          <p className="text-xs text-muted-foreground">Bahasa: {settings.language} · Zona waktu: WITA (Asia/Makassar) · Mata uang: Rupiah</p>
        </section>

        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Brand & konten</h2>
          {textFields.map(([k, label]) => (
            <div key={k} className="grid gap-1.5">
              <Label htmlFor={k}>{label}</Label>
              {k === "brand_description" || k === "products" || k === "audience" || k === "goals" ? (
                <Textarea id={k} rows={2} value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} />
              ) : (
                <Input id={k} value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} />
              )}
            </div>
          ))}
        </section>

        <section className="space-y-3 rounded-xl border bg-card p-4 lg:col-span-2">
          <h2 className="font-semibold">Profil perusahaan</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5"><Label htmlFor="cn">Nama perusahaan</Label><Input id="cn" value={t.company_name} onChange={(e) => setT({ ...t, company_name: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label htmlFor="sl">Slogan</Label><Input id="sl" value={t.slogan} onChange={(e) => setT({ ...t, slogan: e.target.value })} /></div>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="vi">Visi</Label><Textarea id="vi" rows={2} value={t.vision} onChange={(e) => setT({ ...t, vision: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="mi">Misi</Label><Textarea id="mi" rows={4} value={t.mission} onChange={(e) => setT({ ...t, mission: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="cu">Budaya</Label><Textarea id="cu" rows={3} value={t.culture} onChange={(e) => setT({ ...t, culture: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="up">System prompt universal karyawan</Label><Textarea id="up" rows={10} value={t.universal_prompt} onChange={(e) => setT({ ...t, universal_prompt: e.target.value })} /></div>
        </section>
      </div>
    </div>
  );
}

function Field({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
      {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
