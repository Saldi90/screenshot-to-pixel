import { useMemo, useState, type CSSProperties } from "react";
import { Activity, Coffee, Monitor, UsersRound, Video, BriefcaseBusiness, Sparkles, CalendarDays, CheckCircle2, Zap } from "lucide-react";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import "./virtual-office-scene.css";

type OfficeDepartment = { id: string; name: string; description: string | null };
type OfficeAgent = {
  id: string;
  name: string;
  title: string;
  department_id: string | null;
  current_task_id: string | null;
  is_active: boolean;
  status: string;
};
type OfficeTask = { id: string; title: string; status: string };
type ViewFilter = "all" | "active" | "idle";

const ACTIVE_STATUSES = new Set([
  "PLANNING", "RESEARCHING", "WORKING", "GENERATING", "RENDERING",
  "IN_MEETING", "REVIEWING", "REVISING",
]);
const STATUS_LABEL: Record<string, string> = {
  IDLE: "Standby", PLANNING: "Merancang", RESEARCHING: "Riset", WORKING: "Bekerja",
  GENERATING: "Membuat", RENDERING: "Rendering", IN_MEETING: "Rapat",
  REVIEWING: "Quality check", REVISING: "Revisi", WAITING_FOR_DEPENDENCY: "Menunggu",
  WAITING_FOR_APPROVAL: "Menunggu persetujuan", BLOCKED: "Terblokir",
  COMPLETED: "Selesai", PAUSED: "Dijeda", ERROR: "Error", OFFLINE: "Offline",
};

const DEPARTMENT_COLORS = ["violet", "blue", "orange", "pink", "teal", "amber", "indigo", "green"];

export function VirtualOfficeScene({
  departments,
  agents,
  tasks,
  emergencyStop,
}: {
  departments: OfficeDepartment[];
  agents: OfficeAgent[];
  tasks: OfficeTask[];
  emergencyStop: boolean;
}) {
  const [filter, setFilter] = useState<ViewFilter>("all");
  const taskById = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks]);
  const departmentIds = new Set(departments.map((department) => department.id));
  const unassigned = agents.filter((agent) => !agent.department_id || !departmentIds.has(agent.department_id));
  const rooms = [
    ...departments.map((department) => ({
      ...department,
      members: agents.filter((agent) => agent.department_id === department.id),
    })),
    ...(unassigned.length ? [{ id: "unassigned", name: "Area Kolaborasi", description: "Ruang bersama tim", members: unassigned }] : []),
  ];
  const isMoving = (agent: OfficeAgent) => agent.is_active && !emergencyStop && ACTIVE_STATUSES.has(agent.status);
  const movingCount = agents.filter(isMoving).length;
  const activeTasks = tasks.filter((task) => ["RUNNING", "IN_PROGRESS", "WORKING", "IN_REVIEW"].includes(task.status)).length;
  const queuedTasks = tasks.filter((task) => task.status === "QUEUED").length;
  const reviewTasks = tasks.filter((task) => task.status === "IN_REVIEW").length;
  const shownCount = agents.filter((agent) => filter === "all" || (filter === "active" ? isMoving(agent) : !isMoving(agent))).length;

  return (
    <section className="office-live-panel office-studio-panel" aria-labelledby="office-live-title">
      <header className="office-studio-topbar">
        <div className="office-studio-brand">
          <span className="office-studio-logo">G</span>
          <div><strong>Gesit Visual Studio</strong><span>Virtual Office AI</span></div>
        </div>
        <p className="office-studio-tagline">Studio kreatif digital berbasis AI untuk desain, video,<br className="hidden sm:block" /> dan solusi visual bisnis.</p>
        <div className="office-studio-status">
          <span className={movingCount ? "is-live" : "is-standby"} />
          {movingCount ? "Kantor Aktif" : "Kantor Standby"}
          <span className="office-studio-status-count"><UsersRound /> {agents.length} Orang</span>
        </div>
      </header>

      <div className="office-studio-floor">
        <div className="office-studio-floor-grid" aria-hidden="true" />
        <div className="office-studio-floor-decoration office-studio-floor-decoration--one" aria-hidden="true" />
        <div className="office-studio-floor-decoration office-studio-floor-decoration--two" aria-hidden="true" />
        <div className="office-studio-floor-head">
          <span className="office-studio-floor-title"><Sparkles /> Gesit Digital Studio</span>
          <div className="office-studio-live-counter"><span className={movingCount ? "is-live" : "is-standby"} />{movingCount} staf sedang bekerja</div>
        </div>
        <div className="office-studio-floor-rooms">
          {rooms.map((room, roomIndex) => {
            const roomMembers = room.members.filter((agent) => filter === "all" || (filter === "active" ? isMoving(agent) : !isMoving(agent)));
            const roomActive = room.members.filter(isMoving).length;
            const color = DEPARTMENT_COLORS[roomIndex % DEPARTMENT_COLORS.length];
            const isMeeting = room.name.toLowerCase().includes("meeting") || room.name.toLowerCase().includes("rapat");
            return (
              <article key={room.id} className={`office-studio-zone office-studio-zone--${color} ${isMeeting ? "office-studio-zone--meeting" : ""}`} style={{ "--zone-delay": `${roomIndex * 70}ms` } as CSSProperties}>
                <div className="office-studio-zone-label">
                  <span className="office-studio-zone-icon">{isMeeting ? <Video /> : <Monitor />}</span>
                  <div><h3>{room.name}</h3><small>{roomActive} aktif · {room.members.length} staf</small></div>
                  <span className="office-studio-zone-indicator" />
                </div>
                {room.description ? <p className="office-studio-zone-description">{room.description}</p> : null}
                <div className="office-studio-desks">
                  {roomMembers.length === 0 ? <p className="office-studio-zone-empty">{filter === "active" ? "Menunggu tugas baru" : "Belum ada staf di area ini"}</p> : roomMembers.slice(0, 8).map((agent, agentIndex) => {
                    const moving = isMoving(agent);
                    const kind = agent.status === "IN_MEETING" ? "meeting" : ["PLANNING", "REVIEWING", "REVISING"].includes(agent.status) ? "think" : "work";
                    const task = agent.current_task_id ? taskById.get(agent.current_task_id) : undefined;
                    const status = emergencyStop && agent.is_active ? "PAUSED" : agent.is_active ? agent.status : "IDLE";
                    return (
                      <div key={agent.id} className={`office-studio-desk ${moving ? `office-studio-desk--${kind}` : "office-studio-desk--idle"}`} style={{ "--desk-delay": `${(agentIndex % 6) * 150}ms` } as CSSProperties} title={`${agent.name} · ${STATUS_LABEL[status] ?? status}${task ? ` · ${task.title}` : ""}`}>
                        <div className="office-studio-person"><AgentAvatar name={agent.name} active={moving} size="sm" /><span className="office-studio-person-arm" /></div>
                        <div className="office-studio-desk-surface"><span className="office-studio-monitor"><i /><i /><i /></span><span className="office-studio-keyboard" /></div>
                        <div className="office-studio-desk-name"><strong>{agent.name}</strong><small>{moving ? STATUS_LABEL[status] ?? status : "Standby"}</small></div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
          <div className="office-studio-collab-zone"><Coffee /><div><strong>Area Coffee & Briefing</strong><span>Ruang santai dan kolaborasi</span></div><span className="office-studio-collab-cups">☕ ☕</span></div>
        </div>
        <div className="office-studio-floor-footer"><span><BriefcaseBusiness /> Ruang kerja digital</span><span>{shownCount} dari {agents.length} staf ditampilkan</span></div>
      </div>

      <div className="office-studio-controls">
        <div className="office-live-legend"><Activity /> Animasi kerja mengikuti status aktual; ambience kantor tetap berjalan saat standby.</div>
        <div className="office-live-filters" role="group" aria-label="Filter staf">
          {([{ id: "all", label: "Semua" }, { id: "active", label: "Aktif" }, { id: "idle", label: "Idle" }] as const).map((item) => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} className={filter === item.id ? "is-selected" : ""} onClick={() => setFilter(item.id)}>{item.label}</button>
          ))}
        </div>
      </div>

      <div className="office-studio-metrics">
        <div><UsersRound /><strong>{agents.length}</strong><span>Anggota Tim</span></div>
        <div><CheckCircle2 /><strong>{activeTasks}</strong><span>Tugas Berjalan</span></div>
        <div><CalendarDays /><strong>{reviewTasks}</strong><span>Menunggu Review</span></div>
        <div><Zap /><strong>{queuedTasks}</strong><span>Antrean Tugas</span></div>
        <div><Sparkles /><strong>AI</strong><span>Virtual Workspace</span></div>
      </div>
      {emergencyStop ? <p className="office-live-notice">Emergency Stop aktif. Animasi kerja dihentikan; suasana kantor tetap dalam mode standby.</p> : null}
    </section>
  );
}
