import { startWorkflow, createWorker } from "./src";

async function reserveInventory(data: unknown): Promise<void> {
  console.log("[step] Reserving inventory...", data);
  await new Promise((resolve) => setTimeout(resolve, 500));
  console.log("[step] Inventory reserved.");
}

async function sendConfirmationEmail(data: unknown): Promise<void> {
  console.log("[step] Sending confirmation email...", data);
  await new Promise((resolve) => setTimeout(resolve, 500));
  console.log("[step] Email sent.");
}

async function saveRecord(data: unknown): Promise<void> {
  console.log("[step] Saving record to database...", data);
  await new Promise((resolve) => setTimeout(resolve, 500));
  console.log("[step] Record saved.");
}

async function main(): Promise<void> {
  const worker = createWorker();

  const workflowId = await startWorkflow(
    "orderFlow",
    [reserveInventory, sendConfirmationEmail, saveRecord],
    { user: "test", orderId: "ORD-001" }
  );

  console.log(`Workflow started with ID: ${workflowId}`);

  await new Promise((resolve) => setTimeout(resolve, 5000));

  console.log("Shutting down...");
  await worker.close();
  process.exit(0);
}

main().catch(console.error);
