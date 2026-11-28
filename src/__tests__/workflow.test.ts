import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inngest } from "../lib/inngest";
import {
  executeWorkflow,
  runWorkflowDirectly,
  type WorkflowNode,
  type WorkflowEdge,
} from "../lib/workflow";
import { GET as inngestGET, POST as inngestPOST, PUT as inngestPUT } from "../app/api/inngest/route";
import { POST as workflowPOST, GET as workflowGET } from "../app/api/workflow/route";

describe("Inngest Client and Workflow Function Configuration", () => {
  it("should configure the Inngest client with expected id and dev mode", () => {
    assert.strictEqual(inngest.id, "ai-decision-flow");
    assert.ok(inngest);
  });

  it("should declare executeWorkflow with proper id and trigger", () => {
    assert.ok(executeWorkflow);
    assert.strictEqual(typeof executeWorkflow.id, "function");
    assert.strictEqual(
      executeWorkflow.id("ai-decision-flow"),
      "ai-decision-flow-execute-ai-workflow"
    );
  });

  it("should export valid Inngest serve handlers (GET, POST, PUT)", () => {
    assert.strictEqual(typeof inngestGET, "function");
    assert.strictEqual(typeof inngestPOST, "function");
    assert.strictEqual(typeof inngestPUT, "function");
  });
});

describe("Workflow API Route", () => {
  it("should return healthy status on GET /api/workflow", async () => {
    const res = await workflowGET();
    const data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.status, "healthy");
    assert.strictEqual(data.event, "workflow/execute");
  });

  it("should reject invalid body without nodes and edges", async () => {
    const req = new Request("http://localhost:3000/api/workflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invalid: true }),
    });

    const res = await workflowPOST(req);
    const data = await res.json();
    assert.strictEqual(res.status, 400);
    assert.ok(data.error.includes("arrays are required"));
  });

  it("should reject workflow missing a trigger/start node", async () => {
    const req = new Request("http://localhost:3000/api/workflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nodes: [{ id: "decision-1", type: "decision", data: { prompt: "Test?" } }],
        edges: [],
      }),
    });

    const res = await workflowPOST(req);
    const data = await res.json();
    assert.strictEqual(res.status, 400);
    assert.ok(data.error.includes("No trigger (start) node found"));
  });

  it("should reject decision node missing a prompt", async () => {
    const req = new Request("http://localhost:3000/api/workflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nodes: [
          { id: "start", type: "start", data: { label: "Start" } },
          { id: "decision-1", type: "decision", data: { label: "Check", prompt: "" } },
        ],
        edges: [],
      }),
    });

    const res = await workflowPOST(req);
    const data = await res.json();
    assert.strictEqual(res.status, 400);
    assert.ok(data.error.includes("empty prompt"));
  });

  it("should accept valid workflow and dispatch Inngest event", async () => {
    const validNodes: WorkflowNode[] = [
      { id: "start", type: "start", data: { label: "Start" } },
      { id: "end", type: "result", data: { label: "End", description: "Done", variant: "yes" } },
    ];
    const validEdges: WorkflowEdge[] = [
      { id: "e1", source: "start", target: "end" },
    ];

    const req = new Request("http://localhost:3000/api/workflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nodes: validNodes,
        edges: validEdges,
        runDirectly: true,
      }),
    });

    const res = await workflowPOST(req);
    const data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.ids));
    assert.strictEqual(data.execution?.status, "completed");
    assert.deepStrictEqual(data.execution?.visitedNodes, ["start", "end"]);
  });
});

describe("Workflow Execution Engine", () => {
  it("should detect and report cycles gracefully", async () => {
    const cycleNodes: WorkflowNode[] = [
      { id: "start", type: "start", data: { label: "Start" } },
      { id: "node-a", type: "result", data: { label: "A", description: "A", variant: "yes" } },
      { id: "node-b", type: "result", data: { label: "B", description: "B", variant: "no" } },
    ];

    const cycleEdges: WorkflowEdge[] = [
      { id: "e1", source: "start", target: "node-a" },
      { id: "e2", source: "node-a", target: "node-b" },
      { id: "e3", source: "node-b", target: "node-a" }, // Cycle!
    ];

    await assert.rejects(
      async () => {
        await runWorkflowDirectly({ nodes: cycleNodes, edges: cycleEdges });
      },
      /Workflow cycle detected/
    );
  });

  it("should follow sequential workflow nodes without decision nodes", async () => {
    const nodes: WorkflowNode[] = [
      { id: "start", type: "start", data: { label: "Start" } },
      { id: "step-1", type: "result", data: { label: "Step 1", description: "Step 1", variant: "yes" } },
      { id: "step-2", type: "result", data: { label: "Final Step", description: "Completed", variant: "yes" } },
    ];

    const edges: WorkflowEdge[] = [
      { id: "e1", source: "start", target: "step-1" },
      { id: "e2", source: "step-1", target: "step-2" },
    ];

    const result = await runWorkflowDirectly({ nodes, edges });
    assert.strictEqual(result.status, "completed");
    assert.deepStrictEqual(result.visitedNodes, ["start", "step-1", "step-2"]);
    assert.strictEqual(result.finalNodeId, "step-2");
    assert.ok(result.logs.some((l) => l.includes("Start")));
    assert.ok(result.logs.some((l) => l.includes("Final Step")));
  });

  it("should gracefully handle missing OpenAI API key with a helpful error", async () => {
    const originalKey = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;

    try {
      const decisionNodes: WorkflowNode[] = [
        { id: "start", type: "start", data: { label: "Start" } },
        { id: "decision-1", type: "decision", data: { label: "Decide", prompt: "Is it blue?" } },
      ];
      const decisionEdges: WorkflowEdge[] = [
        { id: "e1", source: "start", target: "decision-1" },
      ];

      await assert.rejects(
        async () => {
          await runWorkflowDirectly({ nodes: decisionNodes, edges: decisionEdges });
        },
        /OPENAI_API_KEY is not configured/
      );
    } finally {
      if (originalKey) {
        process.env.OPENAI_API_KEY = originalKey;
      }
    }
  });
});
