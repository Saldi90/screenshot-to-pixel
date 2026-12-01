// Shared, client-safe constants for Gesit Digital Studio.

export const TASK_STATUSES = [
  "BACKLOG",
  "PLANNED",
  "ASSIGNED",
  "QUEUED",
  "IN_PROGRESS",
  "WAITING_FOR_DEPENDENCY",
  "RENDERING",
  "IN_REVIEW",
  "REVISION_REQUIRED",
  "WAITING_FOR_APPROVAL",
  "APPROVED",
  "COMPLETED",
  "BLOCKED",
  "FAILED",
  "CANCELLED",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABEL: Record<string, string> = {
  BACKLOG: "Backlog",
  PLANNED: "Direncanakan",
  ASSIGNED: "Ditugaskan",
  QUEUED: "Antre",
  IN_PROGRESS: "Dikerjakan",
  WAITING_FOR_DEPENDENCY: "Menunggu tugas lain",
  RENDERING: "Rendering",
  IN_REVIEW: "Ditinjau QC",
  REVISION_REQUIRED: "Perlu revisi",
  WAITING_FOR_APPROVAL: "Menunggu persetujuan",
  APPROVED: "Disetujui",
  COMPLETED: "Selesai",
  BLOCKED: "Terblokir",
  FAILED: "Gagal",
  CANCELLED: "Dibatalkan",
};

export const PROJECT_STATUS_LABEL: Record<string, string> = {
  PLANNING: "Perencanaan",
  WAITING_FOR_APPROVAL: "Menunggu persetujuan",
  IN_PROGRESS: "Berjalan",
  BLOCKED: "Terblokir",
  COMPLETED: "Selesai",
  FAILED: "Gagal",
  CANCELLED: "Dibatalkan",
};

export const AGENT_STATUS_LABEL: Record<string, string> = {
  IDLE: "Idle",
  PLANNING: "Merencanakan",
  RESEARCHING: "Riset",
  WORKING: "Bekerja",
  GENERATING: "Generating",
  RENDERING: "Rendering",
  IN_MEETING: "Rapat",
  REVIEWING: "Meninjau",
  REVISING: "Merevisi",
  WAITING_FOR_DEPENDENCY: "Menunggu dependensi",
  WAITING_FOR_APPROVAL: "Menunggu persetujuan",
  BLOCKED: "Terblokir",
  COMPLETED: "Selesai",
  PAUSED: "Dijeda",
  ERROR: "Error",
  OFFLINE: "Offline",
};

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger" | "primary";

export function statusTone(status: string): StatusTone {
  switch (status) {
    case "COMPLETED":
    case "APPROVED":
    case "approved":
    case "succeeded":
      return "success";
    case "IN_PROGRESS":
    case "WORKING":
    case "PLANNING":
    case "GENERATING":
    case "RESEARCHING":
    case "REVIEWING":
    case "REVISING":
    case "IN_REVIEW":
    case "running":
      return "primary";
    case "QUEUED":
    case "ASSIGNED":
    case "PLANNED":
      return "info";
    case "WAITING_FOR_APPROVAL":
    case "WAITING_FOR_DEPENDENCY":
    case "REVISION_REQUIRED":
    case "PAUSED":
    case "pending":
    case "unknown":
      return "warning";
    case "BLOCKED":
    case "FAILED":
    case "ERROR":
    case "rejected":
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

// Production tools. Only tools in AVAILABLE_TOOLS are wired to a real integration.
export const TOOLS = {
  text: { label: "Teks (AI)", description: "Menulis, merencanakan, menganalisis, dan meninjau lewat model AI." },
  web_research: { label: "Riset web", description: "Mengambil data langsung dari internet." },
  image_generation: { label: "Pembuatan gambar", description: "Menghasilkan file gambar." },
  video_generation: { label: "Pembuatan video", description: "Menghasilkan klip video." },
  video_editing: { label: "Editing & rendering video", description: "Menggabungkan, subtitle, rendering MP4." },
  voice: { label: "Suara / voice-over", description: "Menghasilkan narasi suara." },
  audio: { label: "Audio & musik", description: "Efek suara, musik berizin, mixing." },
  publishing: { label: "Publikasi media sosial", description: "Memposting ke akun media sosial." },
} as const;
export type ToolId = keyof typeof TOOLS;
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];
export const AVAILABLE_TOOLS: readonly ToolId[] = ["text"];

export const AI_MODELS = [
  { id: "openai/gpt-6-astra", label: "GPT-6 Astra (default)" },
  { id: "openai/gpt-5.6-luna", label: "GPT-5.6 Luna (lebih ringan)" },
] as const;
export type AiModelId = (typeof AI_MODELS)[number]["id"];
export const DEFAULT_MODEL: AiModelId = "openai/gpt-6-astra";

export const PERMISSIONS = {
  plan_projects: "Merencanakan proyek dari perintah Owner",
  delegate: "Mendelegasikan tugas ke staf",
  report_owner: "Membuat laporan untuk Owner",
  review_results: "Meninjau hasil kerja (QC)",
  execute_assigned_tasks: "Mengerjakan tugas yang ditugaskan",
} as const;

export const KNOWLEDGE_CATEGORIES: Record<string, string> = {
  vision_mission: "Visi & misi",
  culture: "Budaya",
  brand: "Brand",
  product: "Produk / topik",
  audience: "Target audiens",
  owner_preference: "Preferensi Owner",
  sop: "SOP",
  idea: "Gagasan",
  meeting_decision: "Keputusan rapat",
  issue: "Riwayat masalah",
  strategy_success: "Strategi berhasil",
  strategy_failure: "Strategi gagal",
  learning: "Pembelajaran",
  other: "Lainnya",
};

export const MESSAGE_TYPE_LABEL: Record<string, string> = {
  brief: "Brief",
  request_info: "Permintaan info",
  result: "Hasil kerja",
  feedback: "Feedback",
  revision: "Permintaan revisi",
  issue: "Masalah",
  idea: "Gagasan",
  approval_request: "Minta persetujuan",
  report: "Laporan",
  instruction: "Instruksi",
};

export const ACTIVE_TASK_STATUSES = ["QUEUED", "IN_PROGRESS", "IN_REVIEW", "WAITING_FOR_APPROVAL"];
