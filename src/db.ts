export interface WorkflowStep {
  name: string;
  handler: (payload: unknown) => Promise<void>;
}

export interface WorkflowInstance {
  id: string;
  name: string;
  steps: WorkflowStep[];
  payload: unknown;
  currentStep: number;
  retryCount: number;
  status: "pending" | "running" | "completed" | "failed";
}

const store = new Map<string, WorkflowInstance>();

export function saveWorkflow(instance: WorkflowInstance): void {
  store.set(instance.id, instance);
}

export function getWorkflow(id: string): WorkflowInstance | undefined {
  return store.get(id);
}

export function updateWorkflow(
  id: string,
  updates: Partial<WorkflowInstance>
): void {
  const instance = store.get(id);
  if (instance) {
    Object.assign(instance, updates);
    store.set(id, instance);
  }
}

export function getAllWorkflows(): WorkflowInstance[] {
  return Array.from(store.values());
}
