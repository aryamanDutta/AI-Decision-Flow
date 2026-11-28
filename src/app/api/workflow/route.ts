import { NextResponse } from "next/server";
import { inngest } from "@/lib/inngest";
import {
  runWorkflowDirectly,
  type WorkflowNode,
  type WorkflowEdge,
} from "@/lib/workflow";

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: "AI Decision Flow API",
    event: "workflow/execute",
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!Array.isArray(body.nodes) || !Array.isArray(body.edges)) {
      return NextResponse.json(
        { error: "Invalid workflow data: 'nodes' and 'edges' arrays are required." },
        { status: 400 }
      );
    }

    const nodes = body.nodes as WorkflowNode[];
    const edges = body.edges as WorkflowEdge[];

    // Validate workflow structure
    const startNode = nodes.find((n) => n.type === "start");
    if (!startNode) {
      return NextResponse.json(
        { error: "Workflow validation error: No trigger (start) node found in workflow." },
        { status: 400 }
      );
    }

    // Check for decision nodes with missing prompt
    for (const node of nodes) {
      if (node.type === "decision") {
        if (!node.data?.prompt || node.data.prompt.trim() === "") {
          return NextResponse.json(
            {
              error: `Workflow validation error: AI Decision node '${node.data?.label || node.id}' has an empty prompt.`,
            },
            { status: 400 }
          );
        }
      }
    }

    // Always dispatch to Inngest for background execution
    let inngestIds: string[] = [];
    try {
      const inngestResult = await inngest.send({
        name: "workflow/execute",
        data: {
          nodes,
          edges,
        },
      });
      inngestIds = inngestResult.ids || [];
    } catch (inngestErr) {
      console.warn("Inngest event dispatch warning:", inngestErr);
      // We continue to allow direct execution if requested
    }

    // If client requested direct execution or if we want immediate step feedback
    let execution = null;
    let executionError: string | null = null;

    if (body.runDirectly !== false) {
      try {
        execution = await runWorkflowDirectly({ nodes, edges });
      } catch (execErr: unknown) {
        executionError =
          execErr instanceof Error ? execErr.message : "Workflow execution failed";
      }
    }

    return NextResponse.json({
      success: true,
      message: "Workflow submitted successfully",
      ids: inngestIds,
      execution,
      executionError,
    });
  } catch (error) {
    console.error("Workflow API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to submit and execute workflow",
      },
      { status: 500 }
    );
  }
}
