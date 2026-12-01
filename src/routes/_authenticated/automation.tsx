import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, EmptyState } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { supabase } from "@/integrations/supabase/client";
import { heartbeatsQuery, schedulesQuery, settingsQuery, tasksQuery } from "@/lib/gds/queries";
import { resumeWorker, retryTask, runWorkerNow } from "@/lib/gds.functions";
import { computeNextRun } from "@/lib/gds/logic";
import { formatDateTime, timeAgo } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/automation")({
  head: () => pageHead("Pusat Otomasi", "Worker latar belakang, mode kerja, jadwal, dan antrean gagal."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(settingsQuery()),
      context.queryClient.ensureQueryData(schedulesQuery()),
      context.queryClient.ensureQueryData(tasksQuery()),
    ]),
  component: Automation,
});

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function Automation() {
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const { data: schedules } = useSuspenseQuery(schedulesQuery());
  const { data: tasks } = useSuspenseQuery(tasksQuery());
  const { data: heartbeats } = useQuery(heartbeatsQuery());
  const qc = useQueryClient();
  const run = useServerFn(runWorkerNow);
  const resume = useServerFn(resumeWorker);
  const retry = useServerFn(retryTask);

  const runM = useMutation({
    mutationFn: () => run(),
    onSuccess: (r) => { toast.message(r.note); void qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  const resumeM = useMutation({ mutationFn: () => resume(), onSuccess: () => { toast.success("Worker dilanjutkan."); void qc.invalidateQueries(); } });
  const retryM = useMutation({ mutationFn: (taskId: string) => retry({ data: { taskId } }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => toast.error(e.message) });
  const modeM = useMutation({
    mutationFn: async (patch: { autonomous_enabled?: boolean; scheduled_enabled?: boolean }) => {
      const { error } = await supabase.from("company_settings").update(patch).eq("id", 1);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["settings"] }),
    onError: (e) => toast.error(e.message),
  });
  const schedM = useMutation({
    mutationFn: async (v: { id: string; patch: { is_active?: boolean } } | { id: string; remove: true }) => {
      const { error } = "remove" in v ? await supabase.from("schedules").delete().eq("id", v.id) : await supabase.from("schedules").update(v.patch).eq("id", v.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["schedules"] }),
    onError: (e) => toast.error(e.message),
  });

  const deadLetter = tasks.filter((t) => t.status === "FAILED");
  const lastCron = (heartbeats ?? []).find((h) => h.source === "cron");

  return (
    <div>
      <PageHeader
        title="Pusat Otomasi"
        description="Worker berjalan di server setiap 5 menit, tetap aktif walau browser ditutup. Saat aplikasi terbuka, antrean juga didorong langsung."
        actions={<Button onClick={() => runM.mutate()} disabled={runM.isPending || settings.emergency_stop}><Play /> Jalankan worker sekarang</Button>}
      />

      {settings.worker_paused_reason ? (
        <div className="mb-6 grid gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 sm:flex sm:items-center sm:justify-between">
          <p className="text-sm"><span className="font-semibold">Worker dijeda otomatis:</span> {settings.worker_paused_reason}</p>
          <Button size="sm" onClick={() => resumeM.mutate()}>Lanjutkan worker</Button>
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <ModeCard title="Owner Command Mode" desc="Satu perintah Owner menjadi proyek dan tugas." on locked />
        <ModeCard title="Manual Mode" desc="Owner memberi tugas langsung ke staf dari Manajemen Tugas." on locked />
        <ModeCard title="Emergency Stop" desc="Tombol merah di atas menghentikan worker, jadwal, dan pengeluaran baru." on={settings.emergency_stop} locked />
        <ModeCard title="Autonomous Mode" desc="Menjalankan target harian/mingguan/bulanan (jadwal bertipe Otonom) tanpa instruksi baru." on={settings.autonomous_enabled} onChange={(v) => modeM.mutate({ autonomous_enabled: v })} />
        <ModeCard title="Scheduled Mode" desc="Menjalankan pekerjaan sesuai jadwal di bawah." on={settings.scheduled_enabled} onChange={(v) => modeM.mutate({ scheduled_enabled: v })} />
        <ModeCard title="Proactive Mode" desc="Menemukan peluang dan mengusulkan inisiatif. Belum tersedia — dibangun pada tahap berikutnya." on={false} locked />
      </div>

      <section className="mb-6 rounded-xl border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Jadwal & target rutin</h2>
          <ScheduleDialog />
        </div>
        {schedules.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada jadwal. Contoh: "Setiap Senin 08.00, buat rencana konten mingguan."</p> : (
          <ul className="divide-y">
            {schedules.map((s) => (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.name} <span className="text-xs text-muted-foreground">· {s.mode === "autonomous" ? "Otonom" : "Terjadwal"}</span></p>
                  <p className="truncate text-xs text-muted-foreground">
                    {s.frequency === "daily" ? "Harian" : s.frequency === "weekly" ? `Mingguan (${DAYS[s.run_weekday ?? 1]})` : `Bulanan (tgl ${s.run_monthday ?? 1})`} pukul {String(s.run_hour).padStart(2, "0")}.00 WITA · berikutnya {formatDateTime(s.next_run_at)} · terakhir {timeAgo(s.last_run_at)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{s.instruction}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={s.is_active} onCheckedChange={(v) => schedM.mutate({ id: s.id, patch: { is_active: v } })} aria-label={`Aktifkan jadwal ${s.name}`} />
                  <Button size="icon" variant="ghost" onClick={() => { if (window.confirm("Hapus jadwal ini?")) schedM.mutate({ id: s.id, remove: true }); }} aria-label={`Hapus jadwal ${s.name}`}><Trash2 /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-1 font-semibold">Antrean gagal (dead-letter)</h2>
          <p className="mb-3 text-xs text-muted-foreground">Tugas yang gagal setelah batas percobaan atau dengan status hasil tidak diketahui. Periksa lalu kirim ulang.</p>
          {deadLetter.length === 0 ? <p className="text-sm text-muted-foreground">Kosong.</p> : (
            <ul className="space-y-2">
              {deadLetter.map((t) => (
                <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-2.5 text-sm">
                  <div className="min-w-0">
                    <Link to="/projects/$projectId" params={{ projectId: t.project_id }} className="truncate font-medium hover:text-primary">{t.code} {t.title}</Link>
                    <p className="line-clamp-2 text-xs text-destructive">{t.error_log}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => retryM.mutate(t.id)}><RotateCcw /> Coba lagi</Button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-1 font-semibold">Detak worker</h2>
          <p className="mb-3 text-xs text-muted-foreground">Worker terjadwal terakhir: {lastCron ? timeAgo(lastCron.started_at) : "belum pernah berjalan"}</p>
          {(heartbeats ?? []).length === 0 ? <EmptyState title="Belum ada detak" /> : (
            <ul className="space-y-1.5 text-sm">
              {(heartbeats ?? []).slice(0, 15).map((h) => (
                <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <span className="truncate">{formatDateTime(h.started_at)} · {h.source === "cron" ? "Terjadwal" : "Owner"} · {h.note}</span>
                  <StatusBadge status={h.status === "finished" ? "COMPLETED" : h.status === "error" ? "FAILED" : "QUEUED"} label={`${h.steps_processed} langkah`} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function ModeCard({ title, desc, on, locked, onChange }: { title: string; desc: string; on: boolean; locked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{title}</p>
        {locked ? <StatusBadge status={on ? "COMPLETED" : "CANCELLED"} label={on ? "Aktif" : "Tidak aktif"} /> : <Switch checked={on} onCheckedChange={(v) => onChange?.(v)} aria-label={title} />}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
    </div>
  );
}

function ScheduleDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [instruction, setInstruction] = useState("");
  const [mode, setMode] = useState<"scheduled" | "autonomous">("scheduled");
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [hour, setHour] = useState("8");
  const [weekday, setWeekday] = useState("1");
  const [monthday, setMonthday] = useState("1");
  const m = useMutation({
    mutationFn: async () => {
      const rule = { frequency, run_hour: Number(hour), run_weekday: frequency === "weekly" ? Number(weekday) : null, run_monthday: frequency === "monthly" ? Number(monthday) : null };
      const { error } = await supabase.from("schedules").insert({ name: name.trim(), instruction: instruction.trim(), mode, ...rule, next_run_at: computeNextRun(rule, new Date()).toISOString() });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Jadwal dibuat."); setOpen(false); setName(""); setInstruction(""); void qc.invalidateQueries({ queryKey: ["schedules"] }); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus /> Jadwal baru</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Jadwal / target rutin</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5"><Label htmlFor="s-name">Nama</Label><Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="s-ins">Perintah yang dijalankan</Label><Textarea id="s-ins" rows={3} value={instruction} onChange={(e) => setInstruction(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Mode</Label>
              <Select value={mode} onValueChange={(v) => setMode(v as "scheduled" | "autonomous")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="scheduled">Terjadwal</SelectItem><SelectItem value="autonomous">Otonom (target)</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Frekuensi</Label>
              <Select value={frequency} onValueChange={(v) => setFrequency(v as "daily" | "weekly" | "monthly")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="daily">Harian</SelectItem><SelectItem value="weekly">Mingguan</SelectItem><SelectItem value="monthly">Bulanan</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Jam (WITA)</Label>
              <Select value={hour} onValueChange={setHour}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Array.from({ length: 24 }, (_, i) => <SelectItem key={i} value={String(i)}>{String(i).padStart(2, "0")}.00</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {frequency === "weekly" ? (
              <div className="grid gap-1.5">
                <Label>Hari</Label>
                <Select value={weekday} onValueChange={setWeekday}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{DAYS.map((d, i) => <SelectItem key={d} value={String(i)}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ) : frequency === "monthly" ? (
              <div className="grid gap-1.5">
                <Label>Tanggal</Label>
                <Select value={monthday} onValueChange={setMonthday}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Array.from({ length: 28 }, (_, i) => <SelectItem key={i} value={String(i + 1)}>{i + 1}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">Jadwal hanya berjalan bila mode {mode === "autonomous" ? "Autonomous" : "Scheduled"} diaktifkan.</p>
        </div>
        <DialogFooter><Button onClick={() => m.mutate()} disabled={m.isPending || name.trim().length < 2 || instruction.trim().length < 5}>Simpan jadwal</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
