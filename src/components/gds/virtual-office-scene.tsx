import { useMemo, useState, type CSSProperties } from "react";
import { Activity, Coffee, Monitor, UsersRound, Video } from "lucide-react";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import officeImage from "@/assets/gds-office.jpg";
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

const ACTIVE_STATUSES = new Set([
  "PLANNING", "RESEARCHING", "WORKING", "GENERATING", "RENDERING",
  "IN_MEETING", "REVIEWING", "REVISING",
]);
const STATUS_LABEL: Record<string, string> = {
  IDLE: "Idle", PLANNING: "Berpikir", RESEARCHING: "Riset", WORKING: "Bekerja",
  GENERATING: "Membuat", RENDERING: "Rendering", IN_MEETING: "Rapat",
  REVIEWING: "QC", REVISING: "Revisi", WAITING_FOR_DEPENDENCY: "Menunggu",
  WAITING_FOR_APPROVAL: "Menunggu persetujuan", BLOCKED: "Terblokir",
  COMPLETED: "Selesai", PAUSED: "Dijeda", ERROR: "Error", OFFLINE: "Offline",
};

type ViewFilter = "all" | "active" | "idle";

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
      icon: department.name.toLowerCase().includes("video") ? Video : Monitor,
    })),
    ...(unassigned.length ? [{ id: "unassigned", name: "Belum ditempatkan", description: null, members: unassigned, icon: Coffee }] : []),
  ];
  const isMoving = (agent: OfficeAgent) =>
    agent.is_active && !emergencyStop && ACTIVE_STATUSES.has(agent.status);
  const movingCount = agents.filter(isMoving).length;
  const shownCount = agents.filter((agent) => filter === "all" || (filter === "active" ? isMoving(agent) : !isMoving(agent))).length;

  return (
    <section className="office-live-panel" aria-labelledby="office-live-title">
      <div className="office-live-heading">
        <div>
          <div className="office-live-eyebrow"><Activity className="size-3.5" /> LIVE WORKSPACE</div>
          <h2 id="office-live-title">Lantai kantor AI</h2>
          <p>Pergerakan staf mengikuti status kerja dan tugas yang tercatat.</p>
        </div>
        <div className="office-live-summary">
          <span className={movingCount ? "office-live-pulse is-on" : "office-live-pulse"} />
          <strong>{movingCount}</strong><span>sedang aktif</span>
        </div>
      </div>

      <div className="office-live-toolbar">
        <div className="office-live-legend"><span className="office-live-legend-dot" /> Animasi aktif hanya saat staf bekerja</div>
        <div className="office-live-filters" role="group" aria-label="Filter staf">
          {([{ id: "all", label: "Semua" }, { id: "active", label: "Aktif" }, { id: "idle", label: "Idle" }] as const).map((item) => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} className={filter === item.id ? "is-selected" : ""} onClick={() => setFilter(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="office-live-canvas">
        <img className="office-live-backdrop" src={officeImage} alt="" aria-hidden="true" />
        <div className="office-live-backdrop-wash" />
        <div className="office-live-ambience" aria-hidden="true">
          <span className="office-live-ambient-glow office-live-ambient-glow--left" />
          <span className="office-live-ambient-glow office-live-ambient-glow--right" />
          <span className="office-live-ambient-beam" />
          <span className="office-live-ambient-dust office-live-ambient-dust--one" />
          <span className="office-live-ambient-dust office-live-ambient-dust--two" />
        </div>
        <div className="office-live-canvas-top">
          <span><UsersRound className="size-4" /> {agents.length} posisi tim</span>
          <span>{shownCount} ditampilkan</span>
        </div>
        <div className="office-live-room-grid">
          {rooms.map((room, roomIndex) => {
            const Icon = room.icon;
            const members = room.members.filter((agent) => filter === "all" || (filter === "active" ? isMoving(agent) : !isMoving(agent)));
            const roomActive = room.members.filter(isMoving).length;
            return (
              <article className="office-live-room" key={room.id} style={{ "--room-delay": `${roomIndex * 90}ms` } as CSSProperties}>
                <header className="office-live-room-header">
                  <span className="office-live-room-icon"><Icon className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <h3>{room.name}</h3>
                    <p>{roomActive} aktif · {room.members.length} staf</p>
                  </div>
                  <span className="office-live-room-light" aria-label={roomActive ? "Ada aktivitas" : "Tidak ada aktivitas"} />
                </header>
                {room.description ? <p className="office-live-room-description">{room.description}</p> : null}
                {members.length === 0 ? (
                  <p className="office-live-empty">{filter === "active" ? "Belum ada staf aktif di area ini." : "Tidak ada staf pada filter ini."}</p>
                ) : (
                  <div className="office-live-workers">
                    {members.map((agent, agentIndex) => {
                      const moving = isMoving(agent);
                      const kind = agent.status === "IN_MEETING" ? "meeting" : ["PLANNING", "REVIEWING", "REVISING"].includes(agent.status) ? "think" : "focus";
                      const task = agent.current_task_id ? taskById.get(agent.current_task_id) : undefined;
                      const status = emergencyStop && agent.is_active ? "PAUSED" : agent.is_active ? agent.status : "OFFLINE";
                      return (
                        <div
                          key={agent.id}
                          className={`office-live-worker ${moving ? `office-live-worker--active office-live-worker--${kind}` : "office-live-worker--still"}`}
                          style={{ "--worker-delay": `${(agentIndex % 7) * 130}ms` } as CSSProperties}
                          title={`${agent.name} — ${STATUS_LABEL[status] ?? status}`}
                        >
                          <div className="office-live-person">
                            <span className="office-live-avatar"><AgentAvatar name={agent.name} active={agent.is_active} size="sm" /></span>
                            <span className="office-live-arms" aria-hidden="true" />
                            <span className="office-live-desk">
                              <Monitor className="office-live-monitor" aria-hidden="true" />
                              <span className="office-live-screen-glow" />
                              <span className="office-live-typing" aria-hidden="true"><i /><i /><i /></span>
                            </span>
                          </div>
                          <div className="office-live-worker-info">
                            <strong>{agent.name}</strong>
                            <span>{task?.title ?? agent.title}</span>
                            <small className={moving ? "is-working" : ""}>{STATUS_LABEL[status] ?? status}</small>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
        <div className="office-live-canvas-footer">
          <span><Coffee className="size-3.5" /> Area kolaborasi</span>
          <span className="office-live-floor-label">{movingCount > 0 ? "WORKSPACE ACTIVE · GESIT DIGITAL STUDIO" : "STANDBY AMBIENCE · GESIT DIGITAL STUDIO"}</span>
        </div>
      </div>
      {emergencyStop ? <p className="office-live-notice">Emergency Stop aktif. Semua animasi kerja dihentikan sampai operasional dibuka kembali.</p> : null}
    </section>
  );
}
