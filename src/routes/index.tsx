import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, Command, ShieldCheck, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GdsMark } from "@/components/gds/logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gesit Digital Studio — One Vision. One Command. Infinite Creativity." },
      { name: "description", content: "Autonomous AI Creative & Digital Marketing Company. Owner memberi satu perintah, tim karyawan AI merencanakan, mengerjakan, dan melaporkan." },
      { property: "og:title", content: "Gesit Digital Studio" },
      { property: "og:description", content: "Owner memberi satu perintah, tim karyawan AI merencanakan, mengerjakan, dan melaporkan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const pillars = [
  { icon: Command, title: "Satu perintah", text: "Owner menulis satu instruksi. AI CEO menyusun strategi, proyek, tugas, PIC, dan deadline." },
  { icon: Bot, title: "31 karyawan AI", text: "Struktur organisasi lengkap dari eksekutif sampai produksi kreatif, masing-masing dengan prompt, tools, dan KPI." },
  { icon: Workflow, title: "Bekerja 24/7", text: "Worker latar belakang menjalankan antrean tugas, QC, revisi, dan laporan walau browser ditutup." },
  { icon: ShieldCheck, title: "Terkendali", text: "Anggaran, persetujuan Owner, log audit, dan Emergency Stop yang benar-benar menghentikan worker." },
];

function Landing() {
  return (
    <div className="dark min-h-screen bg-background bg-hero-glow text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <GdsMark className="size-9" />
          <div className="leading-tight">
            <p className="font-bold">Gesit Digital Studio</p>
            <p className="text-xs text-muted-foreground">GDS</p>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link to="/auth">Masuk Owner</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16">
        <p className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          Autonomous AI Creative & Digital Marketing Company
        </p>
        <h1 className="mt-6 max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
          One Vision. One Command.{" "}
          <span className="bg-brand-gradient bg-clip-text text-transparent">Infinite Creativity.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Pusat kendali perusahaan kreatif yang dijalankan oleh karyawan AI. Owner menetapkan visi dan target, manajemen dan staf AI bekerja sesuai kewenangannya.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" className="shadow-glow">
            <Link to="/dashboard">
              Buka Executive Dashboard <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <div key={p.title} className="rounded-2xl border bg-card/60 p-5 backdrop-blur">
              <p.icon className="size-5 text-primary" />
              <p className="mt-4 font-semibold">{p.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
