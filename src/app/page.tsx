"use client";

import { useCallback, useState, useEffect } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type NodeProps,
  type Connection,
  type Edge,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import {
  Plus,
  Play,
  Sparkles,
  Workflow,
  Settings2,
  Terminal,
  Save,
  Trash2,
  Zap,
  GitBranch,
  ChevronDown,
  CircleDot,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

// ------------------------------------------
// NODE TYPES
// ------------------------------------------

export type DecisionData = {
  label: string;
  prompt: string;
  lastDecision?: "YES" | "NO" | null;
  isVisited?: boolean;
};

export type ResultData = {
  label: string;
  description: string;
  variant: "yes" | "no";
  isVisited?: boolean;
};

export type StartData = {
  label: string;
  isVisited?: boolean;
};

export type FlowNode =
  | Node<DecisionData, "decision">
  | Node<ResultData, "result">
  | Node<StartData, "start">;

// ------------------------------------------
// START NODE
// ------------------------------------------

function StartNode({ data, selected }: NodeProps<Node<StartData>>) {
  const isVisited = data.isVisited;

  return (
    <div
      className={`min-w-[170px] rounded-xl border px-6 py-4 shadow-xl transition-all ${
        selected
          ? "border-emerald-400 ring-2 ring-emerald-400/30"
          : isVisited
            ? "border-emerald-400 bg-[#122e26]"
            : "border-emerald-500/40 bg-[#10251f]"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-emerald-500/15 p-2">
          <Play size={18} className="text-emerald-400" />
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-widest text-emerald-400">
            Trigger
          </p>
          <p className="text-sm font-semibold text-white">{data.label}</p>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-[#10251f] !bg-emerald-400"
      />
    </div>
  );
}

// ------------------------------------------
// AI DECISION NODE
// ------------------------------------------

function DecisionNode({ data, selected }: NodeProps<Node<DecisionData>>) {
  const isVisited = data.isVisited;

  return (
    <div
      className={`min-w-[240px] rounded-xl border bg-[#171d2a] p-4 shadow-xl transition-all ${
        selected
          ? "border-violet-400 ring-2 ring-violet-500/30 shadow-violet-500/10"
          : isVisited
            ? "border-violet-400/80 ring-1 ring-violet-400/40"
            : "border-white/10"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-[#171d2a] !bg-violet-400"
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-violet-500/15 p-2">
            <Sparkles size={18} className="text-violet-400" />
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-widest text-violet-400">
              AI Decision
            </p>
            <p className="text-sm font-semibold text-white">{data.label}</p>
          </div>
        </div>

        {data.lastDecision && (
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
              data.lastDecision === "YES"
                ? "bg-emerald-500/20 text-emerald-400"
                : "bg-red-500/20 text-red-400"
            }`}
          >
            {data.lastDecision}
          </span>
        )}
      </div>

      <div className="mt-4 rounded-lg bg-black/30 p-3">
        <p className="text-xs leading-5 text-gray-400">
          {data.prompt || "Add a decision prompt..."}
        </p>
      </div>

      <div className="relative mt-4 flex justify-between text-[10px] font-semibold">
        <span className="text-emerald-400">YES</span>
        <span className="text-red-400">NO</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="yes"
        style={{ top: "72%" }}
        className="!h-3 !w-3 !border-2 !border-[#171d2a] !bg-emerald-400"
      />

      <Handle
        type="source"
        position={Position.Right}
        id="no"
        style={{ top: "88%" }}
        className="!h-3 !w-3 !border-2 !border-[#171d2a] !bg-red-400"
      />
    </div>
  );
}

// ------------------------------------------
// RESULT NODE
// ------------------------------------------

function ResultNode({ data, selected }: NodeProps<Node<ResultData>>) {
  const isYes = data.variant === "yes";
  const isVisited = data.isVisited;

  return (
    <div
      className={`min-w-[185px] rounded-xl border p-4 shadow-xl transition-all ${
        selected
          ? isYes
            ? "border-emerald-400 ring-2 ring-emerald-400/40"
            : "border-red-400 ring-2 ring-red-400/40"
          : isVisited
            ? isYes
              ? "border-emerald-400 bg-[#14332a]"
              : "border-red-400 bg-[#351e24]"
            : isYes
              ? "border-emerald-500/30 bg-[#10251f]"
              : "border-red-500/30 bg-[#29191d]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className={`!h-3 !w-3 !border-2 !border-[#171d2a] ${
          isYes ? "!bg-emerald-400" : "!bg-red-400"
        }`}
      />

      <div className="flex items-center gap-2">
        <CircleDot
          size={17}
          className={isYes ? "text-emerald-400" : "text-red-400"}
        />

        <span className="text-sm font-semibold text-white">{data.label}</span>
      </div>

      <p className="mt-2 text-xs text-gray-400">{data.description}</p>
    </div>
  );
}

// ------------------------------------------
// NODE REGISTRY
// ------------------------------------------

const nodeTypes = {
  start: StartNode,
  decision: DecisionNode,
  result: ResultNode,
};

// ------------------------------------------
// INITIAL WORKFLOW TEMPLATE
// ------------------------------------------

const initialNodes: FlowNode[] = [
  {
    id: "start",
    type: "start",
    position: { x: 80, y: 180 },
    data: { label: "Start Workflow" },
  },
  {
    id: "decision-1",
    type: "decision",
    position: { x: 390, y: 145 },
    data: {
      label: "Support Check",
      prompt: "Is this a customer support request?",
    },
  },
  {
    id: "support",
    type: "result",
    position: { x: 800, y: 65 },
    data: {
      label: "Support Team",
      description: "Route request to support.",
      variant: "yes",
    },
  },
  {
    id: "sales",
    type: "result",
    position: { x: 800, y: 310 },
    data: {
      label: "Sales Team",
      description: "Route request to sales.",
      variant: "no",
    },
  },
];

const initialEdges: Edge[] = [
  {
    id: "start-decision",
    source: "start",
    target: "decision-1",
    animated: true,
    style: { stroke: "#818cf8", strokeWidth: 2 },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "#818cf8",
    },
  },
  {
    id: "yes-edge",
    source: "decision-1",
    sourceHandle: "yes",
    target: "support",
    label: "YES",
    animated: true,
    labelStyle: {
      fill: "#34d399",
      fontWeight: 700,
      fontSize: 11,
    },
    style: { stroke: "#34d399", strokeWidth: 2 },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "#34d399",
    },
  },
  {
    id: "no-edge",
    source: "decision-1",
    sourceHandle: "no",
    target: "sales",
    label: "NO",
    animated: true,
    labelStyle: {
      fill: "#f87171",
      fontWeight: 700,
      fontSize: 11,
    },
    style: { stroke: "#f87171", strokeWidth: 2 },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "#f87171",
    },
  },
];

// ------------------------------------------
// WORKFLOW CANVAS COMPONENT
// ------------------------------------------

function FlowCanvas() {
  const [nodes, setNodes, onNodesChange] =
    useNodesState<FlowNode>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNode, setSelectedNode] = useState<string | null>("decision-1");
  const [logs, setLogs] = useState<string[]>([
    "System initialized.",
    "DecisionFlow v1.0 ready.",
    "Workflow template loaded.",
  ]);
  const [running, setRunning] = useState(false);
  const { fitView } = useReactFlow();

  // Restore saved workflow from localStorage on mount asynchronously
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem("decisionflow-workflow");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (
            Array.isArray(parsed.nodes) &&
            Array.isArray(parsed.edges) &&
            parsed.nodes.length > 0
          ) {
            setNodes(parsed.nodes);
            setEdges(parsed.edges);
            setLogs((prev) => [
              ...prev,
              `Restored saved workflow (${parsed.nodes.length} nodes, ${parsed.edges.length} edges).`,
            ]);
          }
        }
      } catch (err) {
        console.warn("Could not load workflow from localStorage:", err);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [setNodes, setEdges]);

  const selected = nodes.find((node) => node.id === selectedNode);

  // ----------------------------------------
  // CONNECT NODES
  // ----------------------------------------
  const onConnect = useCallback(
    (connection: Connection) => {
      const isYes = connection.sourceHandle === "yes";
      const isNo = connection.sourceHandle === "no";
      const color = isYes ? "#34d399" : isNo ? "#f87171" : "#818cf8";
      const label = isYes ? "YES" : isNo ? "NO" : undefined;

      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            label,
            animated: true,
            labelStyle: label
              ? {
                  fill: color,
                  fontWeight: 700,
                  fontSize: 11,
                }
              : undefined,
            style: {
              stroke: color,
              strokeWidth: 2,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color,
            },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  // ----------------------------------------
  // ADD NODES
  // ----------------------------------------
  function addDecisionNode() {
    const id = `decision-${Date.now()}`;
    const newNode: FlowNode = {
      id,
      type: "decision",
      position: {
        x: 350 + Math.random() * 100,
        y: 120 + Math.random() * 200,
      },
      data: {
        label: "New AI Decision",
        prompt: "Is this condition met?",
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setSelectedNode(id);
    setLogs((prev) => [...prev, `Added AI Decision node: ${id}`]);
  }

  function addResultNode(variant: "yes" | "no" = "yes") {
    const id = `result-${Date.now()}`;
    const newNode: FlowNode = {
      id,
      type: "result",
      position: {
        x: 750 + Math.random() * 60,
        y: variant === "yes" ? 100 + Math.random() * 80 : 280 + Math.random() * 80,
      },
      data: {
        label: variant === "yes" ? "Success Outcome" : "Alternative Outcome",
        description: "Action taken based on workflow path.",
        variant,
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setSelectedNode(id);
    setLogs((prev) => [
      ...prev,
      `Added Result node (${variant.toUpperCase()}): ${id}`,
    ]);
  }

  // ----------------------------------------
  // UPDATE NODE PROPERTIES
  // ----------------------------------------
  function updateDecisionPrompt(prompt: string) {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === selectedNode && node.type === "decision"
          ? {
              ...node,
              data: {
                ...node.data,
                prompt,
              },
            }
          : node
      )
    );
  }

  function updateDecisionLabel(label: string) {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === selectedNode && node.type === "decision"
          ? {
              ...node,
              data: {
                ...node.data,
                label,
              },
            }
          : node
      )
    );
  }

  function updateResultLabel(label: string) {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === selectedNode && node.type === "result"
          ? {
              ...node,
              data: {
                ...node.data,
                label,
              },
            }
          : node
      )
    );
  }

  function updateResultDescription(description: string) {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === selectedNode && node.type === "result"
          ? {
              ...node,
              data: {
                ...node.data,
                description,
              },
            }
          : node
      )
    );
  }

  function updateResultVariant(variant: "yes" | "no") {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === selectedNode && node.type === "result"
          ? {
              ...node,
              data: {
                ...node.data,
                variant,
              },
            }
          : node
      )
    );
  }

  // ----------------------------------------
  // DELETE NODE
  // ----------------------------------------
  function deleteNode() {
    if (!selectedNode) return;
    if (selectedNode === "start") {
      setLogs((prev) => [...prev, "Warning: The Start/Trigger node cannot be deleted."]);
      return;
    }

    setNodes((nds) => nds.filter((node) => node.id !== selectedNode));
    setEdges((eds) =>
      eds.filter(
        (edge) =>
          edge.source !== selectedNode && edge.target !== selectedNode
      )
    );

    setLogs((prev) => [...prev, `Deleted node: ${selectedNode}`]);
    setSelectedNode(null);
  }

  // ----------------------------------------
  // VALIDATE WORKFLOW
  // ----------------------------------------
  function validateWorkflow(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const startNode = nodes.find((n) => n.type === "start");
    if (!startNode) {
      errors.push("Missing Trigger (start) node.");
    }

    nodes.forEach((node) => {
      if (node.type === "decision") {
        if (!node.data?.prompt || node.data.prompt.trim() === "") {
          errors.push(
            `Decision node '${node.data?.label || node.id}' is missing a prompt.`
          );
        }

        const outgoing = edges.filter((e) => e.source === node.id);
        if (outgoing.length === 0) {
          errors.push(
            `Decision node '${node.data?.label || node.id}' has no outgoing connections.`
          );
        }
      }
    });

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // ----------------------------------------
  // EXECUTE WORKFLOW
  // ----------------------------------------
  async function runWorkflow() {
    if (running) return;

    // Clear previous execution highlights
    setNodes((nds) =>
      nds.map((node) => {
        if (node.type === "decision") {
          return {
            ...node,
            data: { ...node.data, isVisited: false, lastDecision: null },
          };
        } else if (node.type === "result") {
          return {
            ...node,
            data: { ...node.data, isVisited: false },
          };
        } else {
          return {
            ...node,
            data: { ...node.data, isVisited: false },
          };
        }
      })
    );

    // Client-side validation
    const validation = validateWorkflow();
    if (!validation.valid) {
      setLogs((prev) => [
        ...prev,
        "--------------------------------",
        "Workflow Validation Failed:",
        ...validation.errors.map((err) => `  * ${err}`),
      ]);
      return;
    }

    setRunning(true);
    setLogs((prev) => [
      ...prev,
      "--------------------------------",
      "Submitting workflow to backend & Inngest...",
    ]);

    try {
      const response = await fetch("/api/workflow", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nodes,
          edges,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Workflow submission failed");
      }

      const inngestEventIds = result.ids?.length
        ? result.ids.join(", ")
        : "Queued";

      const executionLogs = result.execution?.logs || [];
      const visitedNodes: string[] = result.execution?.visitedNodes || [];
      const decisionResults: Record<string, "YES" | "NO"> =
        result.execution?.decisionResults || {};

      // Highlight visited nodes on canvas
      if (visitedNodes.length > 0) {
        setNodes((nds) =>
          nds.map((node) => {
            const isVisited = visitedNodes.includes(node.id);
            if (node.type === "decision") {
              return {
                ...node,
                data: {
                  ...node.data,
                  isVisited,
                  lastDecision: decisionResults[node.id] || null,
                },
              };
            } else if (node.type === "result") {
              return {
                ...node,
                data: {
                  ...node.data,
                  isVisited,
                },
              };
            } else {
              return {
                ...node,
                data: {
                  ...node.data,
                  isVisited,
                },
              };
            }
          })
        );
      }

      setLogs((prev) => [
        ...prev,
        "Workflow submitted successfully.",
        `Inngest event ID: ${inngestEventIds}`,
        ...(result.executionError
          ? [`Execution Notice: ${result.executionError}`]
          : executionLogs.length > 0
            ? executionLogs
            : ["Workflow executed in background by Inngest."]),
        "Execution completed.",
      ]);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Workflow execution error:", error);
      setLogs((prev) => [...prev, `ERROR: ${message}`]);
    } finally {
      setRunning(false);
    }
  }

  // ----------------------------------------
  // SAVE / RESET WORKFLOW
  // ----------------------------------------
  function saveWorkflow() {
    const workflow = {
      nodes,
      edges,
      savedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(
        "decisionflow-workflow",
        JSON.stringify(workflow)
      );
      setLogs((prev) => [
        ...prev,
        `Workflow saved locally (${nodes.length} nodes, ${edges.length} edges).`,
      ]);
    } catch (err) {
      console.error(err);
      setLogs((prev) => [...prev, "Unable to save workflow to localStorage."]);
    }
  }

  function resetWorkflow() {
    try {
      localStorage.removeItem("decisionflow-workflow");
    } catch (err) {
      console.error(err);
    }
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSelectedNode("decision-1");
    setLogs((prev) => [...prev, "Workflow reset to initial template."]);
    setTimeout(() => fitView({ padding: 0.25 }), 50);
  }

  // ----------------------------------------
  // RENDER UI
  // ----------------------------------------
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0b0e14] text-white">
      {/* TOP NAVIGATION */}
      <header className="flex h-[65px] shrink-0 items-center justify-between border-b border-white/10 bg-[#10141d] px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-violet-500/15 p-2">
            <Workflow className="text-violet-400" size={21} />
          </div>

          <div>
            <h1 className="text-sm font-bold tracking-wide">DecisionFlow</h1>
            <p className="text-[10px] text-gray-500">AI Workflow Builder</p>
          </div>

          <div className="ml-5 h-7 w-px bg-white/10" />

          <span className="ml-2 text-xs text-gray-400">My Workflows</span>
          <span className="text-gray-600">/</span>
          <span className="text-xs font-medium text-white">
            Customer Routing
          </span>
          <ChevronDown size={14} className="text-gray-500" />
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-medium text-emerald-400">
            Live
          </span>

          <button
            onClick={resetWorkflow}
            title="Reset workflow to default template"
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5 hover:text-white"
          >
            <RotateCcw size={14} />
            Reset
          </button>

          <button
            onClick={saveWorkflow}
            title="Save workflow to localStorage"
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5 hover:text-white"
          >
            <Save size={14} />
            Save
          </button>

          <button
            onClick={runWorkflow}
            disabled={running}
            className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            <Play size={14} />
            {running ? "Executing..." : "Test Run"}
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div className="flex min-h-0 flex-1">
        {/* LEFT TOOLBAR */}
        <aside className="flex w-[65px] shrink-0 flex-col items-center gap-5 border-r border-white/10 bg-[#10141d] py-5">
          <button
            title="Add AI Decision Node"
            onClick={addDecisionNode}
            className="rounded-xl bg-violet-600 p-3 text-white shadow-lg shadow-violet-500/20 transition hover:bg-violet-500"
          >
            <Plus size={20} />
          </button>

          <button
            title="Add Success Result Node"
            onClick={() => addResultNode("yes")}
            className="rounded-lg p-3 text-emerald-400 transition hover:bg-white/5"
          >
            <CheckCircle2 size={19} />
          </button>

          <button
            title="Add Alternative Result Node"
            onClick={() => addResultNode("no")}
            className="rounded-lg p-3 text-red-400 transition hover:bg-white/5"
          >
            <AlertCircle size={19} />
          </button>

          <button
            title="Fit Canvas View"
            onClick={() => fitView({ padding: 0.25 })}
            className="rounded-lg p-3 text-violet-400 transition hover:bg-white/5"
          >
            <Workflow size={19} />
          </button>

          <button
            title="Workflow Branches"
            onClick={() => {
              setLogs((prev) => [
                ...prev,
                `Workflow has ${nodes.length} nodes and ${edges.length} branches.`,
              ]);
            }}
            className="rounded-lg p-3 text-gray-500 transition hover:bg-white/5 hover:text-gray-300"
          >
            <GitBranch size={19} />
          </button>

          <button
            title="Settings / Info"
            onClick={() => setSelectedNode(null)}
            className="rounded-lg p-3 text-gray-500 transition hover:bg-white/5 hover:text-gray-300"
          >
            <Settings2 size={19} />
          </button>
        </aside>

        {/* CANVAS */}
        <main className="relative min-w-0 flex-1 bg-[#0b0e14]">
          <div className="absolute left-5 top-5 z-10">
            <p className="text-sm font-semibold">Workflow Canvas</p>
            <p className="mt-1 text-[11px] text-gray-500">
              Drag nodes · Connect handles · Select to edit
            </p>
          </div>

          <div className="absolute right-5 top-5 z-10 flex items-center gap-2">
            <button
              onClick={addDecisionNode}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#171d2a] px-3 py-2 text-xs text-gray-300 transition hover:border-violet-500/50 hover:text-white"
            >
              <Plus size={14} />
              Add Decision
            </button>

            <button
              onClick={() => addResultNode("yes")}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#171d2a] px-3 py-2 text-xs text-gray-300 transition hover:border-emerald-500/50 hover:text-emerald-400"
            >
              <Plus size={14} />
              Add Result
            </button>
          </div>

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedNode(node.id)}
            onPaneClick={() => setSelectedNode(null)}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            minZoom={0.2}
            maxZoom={1.5}
            forceColorMode="dark"
            proOptions={{ hideAttribution: false }}
          >
            <Background color="#343b4b" gap={22} size={1} />
            <Controls className="!border-white/10 !bg-[#171d2a] [&>button]:!border-white/10 [&>button]:!bg-[#171d2a] [&>button]:!fill-white" />
            <MiniMap
              nodeColor={(node) =>
                node.type === "start"
                  ? "#34d399"
                  : node.type === "result"
                    ? "#818cf8"
                    : "#a78bfa"
              }
              className="!border-white/10 !bg-[#171d2a]"
            />
          </ReactFlow>

          {/* CANVAS FOOTER */}
          <div className="absolute bottom-4 left-5 z-10 flex items-center gap-4 rounded-lg border border-white/10 bg-[#151a25] px-4 py-2 text-[10px] text-gray-400">
            <span>{nodes.length} Nodes</span>
            <span>{edges.length} Connections</span>
            <span className="text-emerald-400">● Canvas Active</span>
          </div>
        </main>

        {/* RIGHT EDITOR PANEL */}
        <aside className="flex w-[320px] shrink-0 flex-col border-l border-white/10 bg-[#10141d]">
          <div className="flex h-[60px] items-center justify-between border-b border-white/10 px-5">
            <div>
              <p className="text-sm font-semibold">Node Configuration</p>
              <p className="text-[10px] text-gray-500">Edit selected node</p>
            </div>
            <Settings2 size={17} className="text-gray-500" />
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {selected?.type === "decision" ? (
              <div className="space-y-5">
                <div className="flex items-center gap-2 rounded-lg border border-violet-500/20 bg-violet-500/10 p-3">
                  <Sparkles size={17} className="text-violet-400" />
                  <span className="text-xs font-semibold text-violet-300">
                    AI Decision Node
                  </span>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-400">
                    Node Name
                  </label>
                  <input
                    value={selected.data.label}
                    onChange={(e) => updateDecisionLabel(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#171d2a] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-400">
                    AI Decision Prompt
                  </label>
                  <textarea
                    rows={5}
                    value={selected.data.prompt}
                    onChange={(e) => updateDecisionPrompt(e.target.value)}
                    placeholder="Enter the question that the AI should evaluate..."
                    className="w-full resize-none rounded-lg border border-white/10 bg-[#171d2a] px-3 py-2.5 text-sm leading-6 text-gray-200 outline-none focus:border-violet-500"
                  />
                  <p className="mt-2 text-[10px] leading-4 text-gray-500">
                    The AI model will evaluate this prompt and return either YES or NO.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-300">
                    Output Branches
                  </p>

                  <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5">
                    <span className="text-xs font-medium text-emerald-400">
                      YES Branch
                    </span>
                    <span className="text-[10px] text-gray-500">
                      True condition
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/5 p-2.5">
                    <span className="text-xs font-medium text-red-400">
                      NO Branch
                    </span>
                    <span className="text-[10px] text-gray-500">
                      False condition
                    </span>
                  </div>
                </div>

                <button
                  onClick={deleteNode}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/20 py-2.5 text-xs text-red-400 transition hover:bg-red-500/10"
                >
                  <Trash2 size={14} />
                  Delete Decision Node
                </button>
              </div>
            ) : selected?.type === "result" ? (
              <div className="space-y-5">
                <div
                  className={`flex items-center gap-2 rounded-lg border p-3 ${
                    selected.data.variant === "yes"
                      ? "border-emerald-500/20 bg-emerald-500/10"
                      : "border-red-500/20 bg-red-500/10"
                  }`}
                >
                  <CircleDot
                    size={17}
                    className={
                      selected.data.variant === "yes"
                        ? "text-emerald-400"
                        : "text-red-400"
                    }
                  />
                  <span
                    className={`text-xs font-semibold ${
                      selected.data.variant === "yes"
                        ? "text-emerald-300"
                        : "text-red-300"
                    }`}
                  >
                    Result Node ({selected.data.variant.toUpperCase()})
                  </span>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-400">
                    Result Label
                  </label>
                  <input
                    value={selected.data.label}
                    onChange={(e) => updateResultLabel(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#171d2a] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-400">
                    Description
                  </label>
                  <textarea
                    rows={4}
                    value={selected.data.description}
                    onChange={(e) => updateResultDescription(e.target.value)}
                    placeholder="Describe the action or destination of this result..."
                    className="w-full resize-none rounded-lg border border-white/10 bg-[#171d2a] px-3 py-2.5 text-sm leading-6 text-gray-200 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-400">
                    Branch Variant
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => updateResultVariant("yes")}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        selected.data.variant === "yes"
                          ? "border-emerald-500 bg-emerald-500/20 text-emerald-400"
                          : "border-white/10 bg-[#171d2a] text-gray-400 hover:text-white"
                      }`}
                    >
                      YES (Success)
                    </button>
                    <button
                      onClick={() => updateResultVariant("no")}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        selected.data.variant === "no"
                          ? "border-red-500 bg-red-500/20 text-red-400"
                          : "border-white/10 bg-[#171d2a] text-gray-400 hover:text-white"
                      }`}
                    >
                      NO (Alternate)
                    </button>
                  </div>
                </div>

                <button
                  onClick={deleteNode}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/20 py-2.5 text-xs text-red-400 transition hover:bg-red-500/10"
                >
                  <Trash2 size={14} />
                  Delete Result Node
                </button>
              </div>
            ) : selected?.type === "start" ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3">
                  <Play size={17} className="text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-300">
                    Trigger Node
                  </span>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#171d2a] p-4 text-xs text-gray-400">
                  <p className="font-semibold text-white">Entry Point</p>
                  <p className="mt-2 leading-5">
                    This is the entry trigger of the workflow. Connect its right handle to the first AI decision node.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Settings2 size={30} className="text-gray-600" />
                <p className="mt-4 text-sm font-medium text-gray-400">
                  No node selected
                </p>
                <p className="mt-2 text-xs leading-5 text-gray-600">
                  Select a node on the canvas to configure its properties, or add new nodes from the toolbar.
                </p>
              </div>
            )}
          </div>

          {/* EXECUTION LOGS */}
          <div className="border-t border-white/10">
            <div className="flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-2">
                <Terminal size={16} className="text-violet-400" />
                <span className="text-xs font-semibold">Execution Logs</span>
              </div>

              <button
                onClick={() => setLogs([])}
                className="text-[10px] text-gray-500 hover:text-white"
              >
                Clear
              </button>
            </div>

            <div className="max-h-[180px] space-y-1.5 overflow-y-auto px-5 pb-4 font-mono">
              {logs.map((log, index) => {
                const isErr =
                  log.startsWith("ERROR") ||
                  log.startsWith("Validation") ||
                  log.includes("Missing");
                const isDecision = log.startsWith("Decision:");
                const isSuccess =
                  log.includes("completed") ||
                  log.includes("successfully") ||
                  log.includes("ready");

                return (
                  <div key={index} className="flex gap-2 text-[10px]">
                    <span className="shrink-0 text-violet-400">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`leading-4 ${
                        isErr
                          ? "text-red-400 font-semibold"
                          : isDecision
                            ? "text-emerald-400 font-semibold"
                            : isSuccess
                              ? "text-emerald-300"
                              : "text-gray-400"
                      }`}
                    >
                      {log}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* BOTTOM STATUS BAR */}
      <footer className="flex h-[30px] shrink-0 items-center justify-between border-t border-white/10 bg-[#10141d] px-5 text-[10px] text-gray-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <span className="text-emerald-400">●</span>
            System Ready
          </span>
          <span>DecisionFlow v1.0</span>
        </div>

        <div className="flex items-center gap-2">
          <Zap size={12} className="text-violet-400" />
          Inngest workflow engine connected
        </div>
      </footer>
    </div>
  );
}

// ------------------------------------------
// MAIN PAGE EXPORT
// ------------------------------------------

export default function Home() {
  return (
    <ReactFlowProvider>
      <FlowCanvas />
    </ReactFlowProvider>
  );
}
