import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  BookOpen,
  Bot,
  Building2,
  CheckSquare,
  Cog,
  Command,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Moon,
  Network,
  OctagonX,
  Plug,
  ScrollText,
  Sun,
  Timer,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { GdsMark } from "@/components/gds/logo";
import { approvalsQuery, settingsQuery } from "@/lib/gds/queries";
import { setEmergencyStop } from "@/lib/gds.functions";
import { useWorkerPump } from "@/hooks/use-worker-pump";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: isOwner } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "owner" });
    if (!isOwner) throw redirect({ to: "/no-access" });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  component: AppLayout,
});

const nav = [
  { to: "/dashboard", label: "Executive Dashboard", icon: LayoutDashboard },
  { to: "/office", label: "Kantor Virtual AI", icon: Building2 },
  { to: "/command", label: "Owner Command Center", icon: Command },
  { to: "/organization", label: "Struktur Organisasi", icon: Network },
  { to: "/employees", label: "Karyawan AI", icon: Bot },
  { to: "/projects", label: "Proyek", icon: FolderKanban },
  { to: "/tasks", label: "Manajemen Tugas", icon: CheckSquare },
  { to: "/communication", label: "Komunikasi Internal", icon: MessagesSquare },
  { to: "/memory", label: "Memori Perusahaan", icon: BookOpen },
  { to: "/approvals", label: "Pusat Persetujuan", icon: ShieldCheck },
  { to: "/automation", label: "Pusat Otomasi", icon: Timer },
  { to: "/integrations", label: "Integrasi API", icon: Plug },
  { to: "/settings", label: "Pengaturan", icon: Cog },
  { to: "/logs", label: "Log Sistem", icon: ScrollText },
] as const;

function AppLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: settings } = useQuery(settingsQuery());
  const { data: approvals } = useQuery(approvalsQuery());
  const pending = (approvals ?? []).filter((a) => a.status === "pending").length;
  useWorkerPump();

  const emergency = useServerFn(setEmergencyStop);
  const stop = useMutation({
    mutationFn: (active: boolean) => emergency({ data: { active } }),
    onSuccess: (_d, active) => {
      toast[active ? "warning" : "success"](active ? "Emergency Stop aktif. Semua pekerjaan dihentikan." : "Operasional dilanjutkan.");
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Gagal"),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle("dark");
    window.localStorage.setItem("gds-theme", isDark ? "dark" : "light");
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <Link to="/dashboard" className="flex items-center gap-2.5 px-1 py-1.5">
            <GdsMark className="size-8 shrink-0" />
            <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
              <p className="truncate text-sm font-bold text-sidebar-accent-foreground">Gesit Digital Studio</p>
              <p className="truncate text-[11px] text-sidebar-foreground/70">One Vision. One Command.</p>
            </div>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton asChild isActive={pathname.startsWith(item.to)} tooltip={item.label}>
                      <Link to={item.to}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {item.to === "/approvals" && pending > 0 ? <SidebarMenuBadge>{pending}</SidebarMenuBadge> : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="px-2 pb-1 text-[11px] text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
            <p className="truncate">Owner: {user.email}</p>
          </div>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => void signOut()} tooltip="Keluar">
                <LogOut />
                <span>Keluar</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur">
          <SidebarTrigger />
          <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-muted-foreground">
            <Activity className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">
              {settings?.emergency_stop
                ? "Operasional dihentikan (Emergency Stop)"
                : settings?.worker_paused_reason
                  ? `Worker dijeda: ${settings.worker_paused_reason}`
                  : "Operasional berjalan"}
            </span>
          </div>
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Ganti tema terang/gelap">
            <Sun className="hidden dark:block" />
            <Moon className="dark:hidden" />
          </Button>
          {settings?.emergency_stop ? (
            <Button size="sm" onClick={() => stop.mutate(false)} disabled={stop.isPending}>
              Lanjutkan operasional
            </Button>
          ) : (
            <Button size="sm" variant="destructive" onClick={() => stop.mutate(true)} disabled={stop.isPending}>
              <OctagonX /> Emergency Stop
            </Button>
          )}
        </header>
        {settings?.emergency_stop ? (
          <div className="border-b border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            Emergency Stop aktif sejak {settings.emergency_at ? new Date(settings.emergency_at).toLocaleString("id-ID", { timeZone: "Asia/Makassar" }) : "-"}. Worker, scheduler, dan pengeluaran baru dihentikan.
          </div>
        ) : null}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
