import OpenAI from "openai";
import { inngest } from "./inngest";

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not configured in environment variables. Please configure OPENAI_API_KEY in .env.local"
    );
  }
  return new OpenAI({ apiKey });
}

export type WorkflowNode = {
  id: string;
  type?: string;
  data?: {
    label?: string;
    prompt?: string;
    name?: string;
    description?: string;
    variant?: "yes" | "no";
  };
  position?: { x: number; y: number };
};

export type WorkflowEdge = {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  label?: string;
};

export type WorkflowInput = {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  runId?: string;
};

export type ExecutionResult = {
  status: "completed" | "failed";
  logs: string[];
  visitedNodes: string[];
  finalNodeId?: string;
  decisionResults?: Record<string, string>;
  error?: string;
};

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-ai-workflow",
    triggers: {
      event: "workflow/execute",
    },
  },
  async ({ event, step }) => {
    const { nodes, edges } = event.data as WorkflowInput;

    if (!Array.isArray(nodes) || !Array.isArray(edges)) {
      throw new Error("Invalid workflow data: nodes and edges must be arrays");
    }

    const logs: string[] = [];
    const visited = new Set<string>();

    let currentNode = nodes.find((node) => node.type === "start");

    if (!currentNode) {
      throw new Error("No trigger node found");
    }

    let decision: string | null = null;

    for (let i = 0; i < 50; i++) {
      if (!currentNode) break;

      if (visited.has(currentNode.id)) {
        throw new Error("Workflow cycle detected");
      }

      visited.add(currentNode.id);

      const nodeName =
        currentNode.data?.name || currentNode.data?.label || currentNode.id;
      logs.push(`Executing: ${nodeName}`);

      // Evaluate AI decision nodes
      if (currentNode.type === "decision") {
        const prompt = currentNode.data?.prompt;

        if (!prompt) {
          throw new Error(`Missing prompt in node ${currentNode.id}`);
        }

        decision = await step.run(
          `evaluate-${currentNode.id}`,
          async () => {
            const openai = getOpenAIClient();
            const response = await openai.chat.completions.create({
              model: "gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content:
                    "Evaluate the decision prompt. Return exactly YES or NO. Do not provide explanations.",
                },
                {
                  role: "user",
                  content: prompt,
                },
              ],
              temperature: 0,
              max_tokens: 5,
            });

            const content =
              response.choices[0]?.message?.content?.trim().toUpperCase() || "";
            const cleanResult = content.replace(/[^A-Z]/g, "");

            if (cleanResult !== "YES" && cleanResult !== "NO") {
              throw new Error(`AI returned an invalid decision: ${content}`);
            }

            return cleanResult;
          }
        );

        logs.push(`Decision: ${decision}`);
      }

      const outgoingEdges = edges.filter(
        (edge) => edge.source === currentNode!.id
      );

      if (outgoingEdges.length === 0) {
        logs.push("Workflow completed");
        break;
      }

      let nextEdge: WorkflowEdge | undefined;

      if (decision) {
        nextEdge = outgoingEdges.find(
          (edge) =>
            (edge.sourceHandle || edge.label || "")
              .toString()
              .toUpperCase() === decision
        );
      } else {
        nextEdge = outgoingEdges[0];
      }

      if (!nextEdge) {
        logs.push("No matching branch found");
        break;
      }

      currentNode = nodes.find((node) => node.id === nextEdge!.target);

      decision = null;

      if (!currentNode) {
        throw new Error("Next workflow node not found");
      }
    }

    return {
      status: "completed",
      logs,
      visitedNodes: Array.from(visited),
    };
  }
);

export async function runWorkflowDirectly(
  input: WorkflowInput
): Promise<ExecutionResult> {
  const { nodes, edges } = input;

  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    throw new Error("Invalid workflow data: nodes and edges must be arrays");
  }

  const logs: string[] = [];
  const visited = new Set<string>();
  const decisionResults: Record<string, string> = {};

  let currentNode = nodes.find((node) => node.type === "start");

  if (!currentNode) {
    throw new Error("No trigger (start) node found in workflow");
  }

  let decision: string | null = null;

  for (let i = 0; i < 50; i++) {
    if (!currentNode) break;

    if (visited.has(currentNode.id)) {
      throw new Error(`Workflow cycle detected at node: ${currentNode.id}`);
    }

    visited.add(currentNode.id);
    const nodeLabel =
      currentNode.data?.name || currentNode.data?.label || currentNode.id;
    logs.push(`Executing: ${nodeLabel}`);

    if (currentNode.type === "decision") {
      const prompt = currentNode.data?.prompt;
      if (!prompt) {
        throw new Error(`Missing prompt in decision node: ${currentNode.id}`);
      }

      const openai = getOpenAIClient();
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "Evaluate the decision prompt. Return exactly YES or NO. Do not provide explanations.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0,
        max_tokens: 5,
      });

      const content =
        response.choices[0]?.message?.content?.trim().toUpperCase() || "";
      const cleanResult = content.replace(/[^A-Z]/g, "");

      if (cleanResult !== "YES" && cleanResult !== "NO") {
        throw new Error(`AI returned an invalid decision: ${content}`);
      }

      decision = cleanResult;
      decisionResults[currentNode.id] = decision;
      logs.push(`Decision: ${decision}`);
    }

    const outgoingEdges = edges.filter(
      (edge) => edge.source === currentNode!.id
    );

    if (outgoingEdges.length === 0) {
      logs.push(`Workflow completed at node: ${nodeLabel}`);
      break;
    }

    let nextEdge: WorkflowEdge | undefined;

    if (decision) {
      nextEdge = outgoingEdges.find(
        (edge) =>
          (edge.sourceHandle || edge.label || "")
            .toString()
            .toUpperCase() === decision
      );
    } else {
      nextEdge = outgoingEdges[0];
    }

    if (!nextEdge) {
      logs.push(
        `No matching branch for decision '${decision}'. Ending workflow.`
      );
      break;
    }

    const targetNode = nodes.find((node) => node.id === nextEdge!.target);
    if (!targetNode) {
      throw new Error(
        `Target node '${nextEdge.target}' referenced by edge not found in workflow`
      );
    }

    currentNode = targetNode;
    decision = null;
  }

  return {
    status: "completed",
    logs,
    visitedNodes: Array.from(visited),
    finalNodeId: currentNode?.id,
    decisionResults,
  };
}
