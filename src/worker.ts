import { Worker, Job } from "bullmq";
import { getWorkflow, updateWorkflow } from "./db";
import { workflowQueue, connection } from "./queue";

const MAX_RETRIES = 3;

interface StepJobData {
  workflowId: string;
}

export function createWorker(): Worker<StepJobData> {
  const worker = new Worker<StepJobData>(
    "workflow-steps",
    async (job: Job<StepJobData>) => {
      const { workflowId } = job.data;
      const instance = getWorkflow(workflowId);

      if (!instance) {
        console.error(`[flow-sdk] Workflow ${workflowId} not found`);
        return;
      }

      const stepIndex = instance.currentStep;
      const step = instance.steps[stepIndex];

      if (!step) {
        console.error(
          `[flow-sdk] Step ${stepIndex} not found for workflow ${instance.name}`
        );
        return;
      }

      updateWorkflow(workflowId, { status: "running" });

      console.log(
        `[flow-sdk] Executing step "${step.name}" (${stepIndex + 1}/${instance.steps.length}) for workflow "${instance.name}"`
      );

      try {
        await step.handler(instance.payload);

        console.log(`[flow-sdk] Step "${step.name}" completed successfully`);

        const nextStep = stepIndex + 1;

        if (nextStep >= instance.steps.length) {
          updateWorkflow(workflowId, {
            status: "completed",
            currentStep: nextStep,
            retryCount: 0,
          });
          console.log(`[flow-sdk] Workflow "${instance.name}" completed`);
        } else {
          updateWorkflow(workflowId, {
            currentStep: nextStep,
            retryCount: 0,
          });
          await workflowQueue.add("execute-step", { workflowId });
        }
      } catch (error) {
        const retryCount = instance.retryCount + 1;

        if (retryCount >= MAX_RETRIES) {
          updateWorkflow(workflowId, {
            status: "failed",
            retryCount,
          });
          console.error(
            `[flow-sdk] Workflow "${instance.name}" failed at step "${step.name}" after ${MAX_RETRIES} retries`
          );
        } else {
          updateWorkflow(workflowId, { retryCount });
          console.log(
            `[flow-sdk] Step "${step.name}" failed, retry attempt ${retryCount}/${MAX_RETRIES}`
          );
          await workflowQueue.add("execute-step", { workflowId });
        }
      }
    },
    { connection }
  );

  worker.on("error", (err) => {
    console.error("[flow-sdk] Worker error:", err);
  });

  console.log("[flow-sdk] Worker started, waiting for jobs...");

  return worker;
}
