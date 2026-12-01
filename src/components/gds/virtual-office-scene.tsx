import { useMemo, useState, type CSSProperties } from "react";
import { Activity, Coffee, Monitor, UsersRound, Video, BriefcaseBusiness, Sparkles, CalendarDays, CheckCircle2, Zap, Armchair, Leaf, PanelsTopLeft } from "lucide-react";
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
const ROOM_COLORS = ["violet", "blue", "orange", "pink", "teal", "amber", "indigo", "green"];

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
    ...(unassigned.length ? [{ id: "unassigned", name: "Studio Kolaborasi", description: "Ruang kerja lintas tim", members: unassigned }] : []),
  ];
  const isMoving = (agent: OfficeAgent) => agent.is_active && !emergencyStop && ACTIVE_STATUSES.has(agent.status);
  const movingCount = agents.filter(isMoving).length;
  const activeTasks = tasks.filter((task) => ["RUNNING", "IN_PROGRESS", "WORKING", "IN_REVIEW"].includes(task.status)).length;
  const queuedTasks = tasks.filter((task) => task.status === "QUEUED").length;
  const reviewTasks = tasks.filter((task) => task.status === "IN_REVIEW").length;
  const shownCount = agents.filter((agent) => filter === "all" || (filter === "active" ? isMoving(agent) : !isMoving(agent))).length;

  return (
    <section className="office-live-panel office-studio-panel office-immersive" aria-labelledby="office-live-title">
      <header className="office-immersive-header">
        <div className="office-studio-brand">
          <span className="office-studio-logo">G</span>
          <div><strong>Gesit Digital Studio</strong><span>One Vision. One Command. Infinite Creativity.</span></div>
        </div>
        <div className="office-immersive-live">
          <span className={movingCount ? "is-live" : "is-standby"} />
          <strong>{movingCount}</strong> staf bekerja
          <span className="office-immersive-divider" />
          <UsersRound /> {agents.length} anggota
        </div>
      </header>

      <div className="office-immersive-stage">
        <div className="office-immersive-sky" aria-hidden="true">
          <div className="office-immersive-window"><span /><span /><span /><span /></div>
          <div className="office-immersive-sunlight" />
        </div>
        <div className="office-immersive-floor">
          <div className="office-immersive-floor-grid" aria-hidden="true" />
          <div className="office-immersive-scene-label">
            <span><Sparkles /> VIRTUAL OFFICE · LIVE WORKSPACE</span>
            <p>Studio kreatif AI — suasana kantor tetap hadir saat tim standby.</p>
          </div>

          <div className="office-immersive-furnishing office-immersive-furnishing--plant plant-a" aria-hidden="true"><Leaf /></div>
          <div className="office-immersive-furnishing office-immersive-furnishing--plant plant-b" aria-hidden="true"><Leaf /></div>
          <div className="office-immersive-furnishing office-immersive-furnishing--reception" aria-hidden="true"><span>G</span><strong>GESIT<br />STUDIO</strong></div>
          <div className="office-immersive-furnishing office-immersive-furnishing--meeting" aria-hidden="true"><Video /><span>MEETING ROOM</span><i /><i /><i /><i /></div>
          <div className="office-immersive-furnishing office-immersive-furnishing--lounge" aria-hidden="true"><Armchair /><Coffee /><span>LOUNGE & COFFEE</span></div>

          <div className="office-immersive-rooms">
            {rooms.map((room, roomIndex) => {
              const roomMembers = room.members.filter((agent) => filter === "all" || (filter === "active" ? isMoving(agent) : !isMoving(agent)));
              const roomActive = room.members.filter(isMoving).length;
              const color = ROOM_COLORS[roomIndex % ROOM_COLORS.length];
              const isMeeting = /meeting|rapat/i.test(room.name);
              return (
                <article key={room.id} className={`office-immersive-room office-immersive-room--${color}`} style={{ "--room-delay": `${roomIndex * 55}ms` } as CSSProperties}>
                  <div className="office-immersive-room-wall" aria-hidden="true" />
                  <div className="office-immersive-room-heading">
                    <span className="office-immersive-room-icon">{isMeeting ? <Video /> : <Monitor />}</span>
                    <div><h3>{room.name}</h3><small>{roomActive} aktif · {room.members.length} staf</small></div>
                    <span className="office-immersive-room-light" />
                  </div>
                  {room.description ? <p className="office-immersive-room-description">{room.description}</p> : null}
                  <div className="office-immersive-desks">
                    {roomMembers.length === 0 ? <p className="office-immersive-empty">{filter === "active" ? "Menunggu tugas masuk" : "Area siap digunakan"}</p> : roomMembers.map((agent, agentIndex) => {
                      const moving = isMoving(agent);
                      const kind = agent.status === "IN_MEETING" ? "meeting" : ["PLANNING", "REVIEWING", "REVISING"].includes(agent.status) ? "think" : "work";
                      const task = agent.current_task_id ? taskById.get(agent.current_task_id) : undefined;
                      const status = emergencyStop && agent.is_active ? "PAUSED" : agent.is_active ? agent.status : "IDLE";
                      return (
                        <div key={agent.id} className={`office-immersive-workstation ${moving ? `is-${kind}` : "is-idle"}`} style={{ "--motion-delay": `${(agentIndex % 7) * 130}ms` } as CSSProperties} title={`${agent.name} · ${STATUS_LABEL[status] ?? status}${task ? ` · ${task.title}` : ""}`}>
                          <div className="office-person-seat" aria-hidden="true">
                            <span className="office-chair-back" />
                            <span className="office-chair-seat" />
                            <span className="office-chair-base" />
                          </div>
                          <div className="office-person-figure" aria-hidden="true">
                            <span className="office-person-hair" />
                            <span className="office-person-head" />
                            <span className="office-person-neck" />
                            <span className="office-person-body" />
                            <span className="office-person-arm office-person-arm--left" />
                            <span className="office-person-arm office-person-arm--right" />
                          </div>
                          <div className="office-immersive-avatar"><AgentAvatar name={agent.name} active={moving} size="sm" /></div>
                          <div className="office-immersive-desk">
                            <span className="office-desk-monitor"><span className="office-immersive-screen"><i /><i /><i /></span><i className="office-monitor-stand" /></span>
                            <span className="office-immersive-keyboard" />
                            <span className="office-desk-top-edge" />
                            <span className="office-immersive-desk-leg office-immersive-desk-leg--left" />
                            <span className="office-immersive-desk-leg office-immersive-desk-leg--right" />
                          </div>
                          <div className="office-immersive-agent-label"><strong>{agent.name}</strong><small>{moving ? STATUS_LABEL[status] ?? status : "Standby"}</small></div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
          <div className="office-immersive-floor-edge" aria-hidden="true" />
        </div>
      </div>

      <div className="office-immersive-toolbar">
        <div className="office-immersive-legend"><Activity /> <span>Gerakan kerja mengikuti status aktual. Animasi ambience tetap aktif saat idle.</span></div>
        <div className="office-live-filters" role="group" aria-label="Filter staf">
          {([{ id: "all", label: "Semua" }, { id: "active", label: "Aktif" }, { id: "idle", label: "Standby" }] as const).map((item) => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} className={filter === item.id ? "is-selected" : ""} onClick={() => setFilter(item.id)}>{item.label}</button>
          ))}
        </div>
      </div>
      <div className="office-immersive-stats">
        <div><UsersRound /><strong>{agents.length}</strong><span>Anggota Tim</span></div>
        <div><CheckCircle2 /><strong>{activeTasks}</strong><span>Tugas Berjalan</span></div>
        <div><CalendarDays /><strong>{reviewTasks}</strong><span>Menunggu Review</span></div>
        <div><Zap /><strong>{queuedTasks}</strong><span>Antrean Tugas</span></div>
        <div><PanelsTopLeft /><strong>AI</strong><span>Virtual Workspace</span></div>
      </div>
      {emergencyStop ? <p className="office-live-notice">Emergency Stop aktif. Animasi kerja dihentikan; ambience kantor tetap berjalan dalam mode standby.</p> : null}
    </section>
  );
}
