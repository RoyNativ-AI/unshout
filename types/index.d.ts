export type State = "waiting" | "now" | "done" | "stopped";
export type Step = { id: string; name: string; state: State };
/** One page the checker opened: what it found the first time, and what is left now. */
export type CheckedPage = { name: string; found: number; left: number };
export type Agent = { id: string; name: string; state: State };
export type Report = { isOn: boolean; steps: Step[]; pages: CheckedPage[]; agents: Agent[] };

declare module "claude-code" {
  interface PluginState {
    unshout: { report: Shaped<Report> };
  }
}
