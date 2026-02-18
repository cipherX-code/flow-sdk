import { Queue } from "bullmq";

export const connection = { maxRetriesPerRequest: null };

export const workflowQueue = new Queue("workflow-steps", { connection });
