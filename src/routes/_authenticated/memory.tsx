import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, EmptyState } from "@/components/gds/page-header";
import { supabase } from "@/integrations/supabase/client";
import { knowledgeQuery } from "@/lib/gds/queries";
import { KNOWLEDGE_CATEGORIES } from "@/lib/gds/constants";
import { formatDateTime } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/memory")({
  head: () => pageHead("Memori Perusahaan", "Pengetahuan permanen perusahaan yang dipakai staf AI."),
  loader: ({ context }) => context.queryClient.ensureQueryData(knowledgeQuery()),
  component: Memory,
});

type K = Tables<"company_knowledge">;
const empty = { id: "", category: "brand", title: "", content: "", source: "Owner", is_official_decision: false, access_level: "all" };

function Memory() {
  const { data: items } = useSuspenseQuery(knowledgeQuery());
  const qc = useQueryClient();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<typeof empty | null>(null);
  const list = items.filter(
    (k) => (cat === "all" || k.category === cat) && (!q || `${k.title} ${k.content}`.toLowerCase().includes(q.toLowerCase())),
  );

  const save = useMutation({
    mutationFn: async (k: typeof empty) => {
      const row = { category: k.category, title: k.title.trim(), content: k.content.trim(), source: k.source.trim() || "Owner", is_official_decision: k.is_official_decision, access_level: k.access_level };
      const { error } = k.id ? await supabase.from("company_knowledge").update(row).eq("id", k.id) : await supabase.from("company_knowledge").insert(row);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Memori disimpan."); setEdit(null); void qc.invalidateQueries({ queryKey: ["knowledge"] }); },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("company_knowledge").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["knowledge"] }),
    onError: (e) => toast.error(e.message),
  });

  const open = (k?: K) =>
    setEdit(k ? { id: k.id, category: k.category, title: k.title, content: k.content, source: k.source, is_official_decision: k.is_official_decision, access_level: k.access_level } : { ...empty });

  return (
    <div>
      <PageHeader
        title="Memori Perusahaan"
        description="Staf AI membaca 15 entri terbaru (kecuali yang khusus Owner) sebelum bekerja. Gagasan tidak dianggap keputusan resmi kecuali ditandai."
        actions={<Button onClick={() => open()}><Plus /> Tambah memori</Button>}
      />
      <div className="mb-4 grid gap-2 sm:flex">
        <Input placeholder="Cari memori…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-xs" aria-label="Cari memori" />
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="sm:w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua kategori</SelectItem>
            {Object.entries(KNOWLEDGE_CATEGORIES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {list.length === 0 ? (
        <EmptyState title="Belum ada memori" description="Tambahkan profil brand, produk, audiens, preferensi, dan SOP agar staf AI bekerja sesuai konteks." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((k) => (
            <div key={k.id} className="rounded-xl border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {KNOWLEDGE_CATEGORIES[k.category]} · v{k.version} · {k.access_level === "owner" ? "khusus Owner" : k.access_level === "management" ? "manajemen" : "semua staf"}
                    {k.is_official_decision ? " · keputusan resmi" : ""}
                  </p>
                  <p className="mt-1 font-semibold">{k.title}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" onClick={() => open(k)} aria-label={`Ubah ${k.title}`}><Pencil /></Button>
                  <Button size="icon" variant="ghost" onClick={() => { if (window.confirm("Hapus memori ini?")) remove.mutate(k.id); }} aria-label={`Hapus ${k.title}`}><Trash2 /></Button>
                </div>
              </div>
              <p className="mt-2 line-clamp-5 whitespace-pre-wrap text-sm text-muted-foreground">{k.content}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">Sumber: {k.source} · {formatDateTime(k.updated_at)}</p>
            </div>
          ))}
        </div>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? "Ubah memori" : "Tambah memori"}</DialogTitle></DialogHeader>
          {edit ? (
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>Kategori</Label>
                  <Select value={edit.category} onValueChange={(v) => setEdit({ ...edit, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(KNOWLEDGE_CATEGORIES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>Hak akses</Label>
                  <Select value={edit.access_level} onValueChange={(v) => setEdit({ ...edit, access_level: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua staf</SelectItem>
                      <SelectItem value="management">Manajemen</SelectItem>
                      <SelectItem value="owner">Khusus Owner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-1.5"><Label htmlFor="k-title">Judul</Label><Input id="k-title" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="k-content">Isi</Label><Textarea id="k-content" rows={6} value={edit.content} onChange={(e) => setEdit({ ...edit, content: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="k-src">Sumber</Label><Input id="k-src" value={edit.source} onChange={(e) => setEdit({ ...edit, source: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={edit.is_official_decision} onCheckedChange={(v) => setEdit({ ...edit, is_official_decision: v })} /> Keputusan resmi
              </label>
            </div>
          ) : null}
          <DialogFooter>
            <Button onClick={() => edit && save.mutate(edit)} disabled={save.isPending || !edit?.title.trim() || !edit?.content.trim()}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
