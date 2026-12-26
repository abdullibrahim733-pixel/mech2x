export type Profile = {
  id: string;
  name: string;
  program: string;
  version: string;
  steps: string[];
  description: string;
};
export type Doc = {
  id?: string;
  title: string;
  kind: "Text" | "Markdown" | "Prompt";
  body: string;
};
export type State = {
  host: string;
  phone: boolean;
  agents: boolean;
  origin: string;
  vps: string;
  usb: { configured: boolean; online: boolean; status: string; note: string };
  packages: Profile[];
  files: Doc[];
  events: { id: string; at: number; message: string }[];
  timer: number | null;
  job: {
    target: string;
    tool: string;
    status: string;
    output: string;
    at: number;
  } | null;
  dock: {
    id: string | null;
    loaded: boolean;
    running: boolean;
    ticks: number;
    sample: string;
    package: Profile | null;
  };
};
export type Action = Record<string, unknown>;
export type Send = (a: Action) => Promise<boolean>;
export const pages = ["Overview", "Modules", "Library", "Activity"] as const;
export type Page = (typeof pages)[number];
export const modals = [
  "Settings",
  "Desktop",
  "VPS",
  "Phone",
  "Codex",
  "Claude Code",
  "Timer",
  "Voice memo",
  "Document",
  "USB watch",
  "Job",
] as const;
export type Modal = (typeof modals)[number];
export function duration(seconds: number) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => n.toString().padStart(2, "0"))
    .join(":");
}
export function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const onPages = import.meta.env.MODE === "pages";

export async function api(action?: Action): Promise<State> {
  if (onPages) return (await import("./pages")).simulate(action);
  const reply = await fetch(action ? "/api/action" : "/api/state", {
    method: action ? "POST" : "GET",
    headers: {
      "X-Orbit": "1",
      "X-Orbit-Client":
        matchMedia("(pointer: coarse)").matches && innerWidth < 900
          ? "mobile"
          : "desktop",
      "Content-Type": "application/json",
      Authorization: "Bearer " + (sessionStorage.orbitKey || ""),
    },
    body: action ? JSON.stringify(action) : undefined,
  });
  if (reply.status === 401) throw new Error("Pair this console");
  if (!reply.ok)
    throw new Error((await reply.json()).error || "Bridge unavailable");
  return reply.json();
}
