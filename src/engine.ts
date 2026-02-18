import { v4 as uuidv4 } from "uuid";
import { WorkflowStep, WorkflowInstance, saveWorkflow } from "./db";
import { workflowQueue } from "./queue";

export async function startWorkflow(
  name: string,
  steps: Array<(payload: unknown) => Promise<void>>,
  payload: unknown
): Promise<string> {
  const id = uuidv4();

  const workflowSteps: WorkflowStep[] = steps.map((handler, index) => ({
    name: handler.name || `step-${index}`,
    handler,
  }));

  const instance: WorkflowInstance = {
    id,
    name,
    steps: workflowSteps,
    payload,
    currentStep: 0,
    retryCount: 0,
    status: "pending",
  };

  saveWorkflow(instance);

  console.log(`[flow-sdk] Workflow "${name}" started (id: ${id})`);

  await workflowQueue.add("execute-step", { workflowId: id });

  return id;
}
