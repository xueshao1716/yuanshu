export function chooseResumeSession<T extends { id: string; updatedAt?: string; createdAt?: string }>(sessions: readonly T[]): T | null;

export type PendingDecision = {
  goalId: string;
  goalTitle: string;
  insight: { id: string; at: string; problem: string; status: string; [key: string]: unknown };
};
export function summarizePendingDecisions(goals: readonly {
  id: string; title: string; status: string;
  insights?: readonly ({ id: string; at: string; problem: string; status: string; [key: string]: unknown })[];
}[]): { count: number; first: PendingDecision | null };

type FocusItem = {
  id?: string | number;
  executionId?: string | number | null;
  runId?: string | number | null;
  queueId?: string | number | null;
};
export function uniqueActiveFocusItems<R extends FocusItem, T extends FocusItem, A extends FocusItem>(input: {
  runs?: readonly R[]; tasks?: readonly T[]; agents?: readonly A[];
}): { runs: R[]; tasks: T[]; agents: A[]; count: number };

export function isNewAccountSnapshot(snapshot: Partial<{
  sessions: readonly unknown[]; deliveries: readonly unknown[]; tasks: readonly unknown[];
  runs: readonly unknown[]; agents: readonly unknown[]; goals: readonly unknown[];
}>): boolean;

export function hasNightFollowup(snapshot: {
  entry?: { execSummary?: string; execRows?: readonly { status?: string; closed?: boolean }[] } | null;
  commitments?: { pending?: number; ask?: number } | null;
  proposals?: { lesson?: number } | null;
  dream?: { skillEligible?: number } | null;
}): boolean;
