"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ReactFlow, { Background, Controls, Edge, Node } from "reactflow";
import "reactflow/dist/style.css";

import InterviewFlowNode from "@/components/InterviewFlowNode";
import PanelistStrip from "@/components/PanelistStrip";
import { useTheme } from "next-themes";

const nodeTypes = {
  question: InterviewFlowNode,
};

const NODE_WIDTH = 360;
const X_GAP = 60;
const Y_GAP = 380;

export default function InterviewPage() {
  const [password, setPassword] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const { theme, setTheme } = useTheme();
  const params = useParams<{ id: string }>();
  const [firstLoad, setFirstLoad] = useState(true);
  const router = useRouter();
  const interviewId = params.id;

  const [loading, setLoading] = useState(true);
  const [interview, setInterview] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);

  // per-node submitting flags
  const [submittingMap, setSubmittingMap] = useState<{ [id: string]: boolean }>(
    {},
  );
  // 👉 GLOBAL THINKING INDICATOR
  const globalThinking = Object.values(submittingMap).some((v) => v === true);

  /* ---------------- fetch interview ---------------- */

  async function fetchInterview({ silent = false } = {}) {
    if (!silent) setLoading(true);
    const res = await fetch(`/api/interview/admin/${interviewId}`, {
      method: "GET",
      headers: {
        Authorization: "Bearer " + password,
      },
    });
    console.log("🚀 ~ fetchInterview ~ res:", res);
    if (!res.ok) {
      if (!silent) setLoading(false);
      router.push("/dashboard");
      return;
    }

    const data = await res.json();
    setInterview(data.interview);
    setQuestions(data.questions);

    if (!silent) setLoading(false);
  }

  useEffect(() => {
    if (authorized) {
      fetchInterview();
    }
  }, [interviewId, authorized]);

  useEffect(() => {
    if (
      interview &&
      interview.mode === "focused" &&
      theme !== "dark" &&
      firstLoad
    ) {
      setTheme("dark");
      setFirstLoad(false);
    }
  }, [interview, firstLoad]);

  /* ---------------- layout helpers ---------------- */

  function buildTree(questions: any[]) {
    const map = new Map<string, any & { children: any[] }>();

    questions.forEach((q) => map.set(q.id, { ...q, children: [] }));

    map.forEach((q) => {
      if (q.parent_id) {
        map.get(q.parent_id)?.children.push(q);
      }
    });

    // stable sibling ordering
    map.forEach((q) => {
      q.children.sort((a: any, b: any) => {
        if (a.created_at && b.created_at) {
          const diff =
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          if (diff !== 0) return diff;
        }
        return String(a.id).localeCompare(String(b.id));
      });
    });

    return [...map.values()].filter((q) => !q.parent_id);
  }

  function measure(node: any): number {
    if (!node.children.length) {
      node._subtreeWidth = NODE_WIDTH;
      return node._subtreeWidth;
    }

    const childrenWidth = node.children
      .map(measure)
      .reduce((a: any, b: any) => a + b, 0);

    const gaps = X_GAP * (node.children.length - 1);

    node._subtreeWidth = Math.max(NODE_WIDTH, childrenWidth + gaps);

    return node._subtreeWidth;
  }

  const EFFECTIVE_Y_GAP = Y_GAP;

  const nodes: Node[] = useMemo(() => {
    if (!questions.length || !interview) return [];

    const roots = buildTree(questions);
    const result: Node[] = [];

    roots.forEach(measure);

    function layout(node: any, x: number, y: number, depth: number) {
      const answer = node.interview_answers?.[0];

      result.push({
        id: String(node.id),
        type: "question",
        position: {
          x: x + node._subtreeWidth / 2 - NODE_WIDTH / 2,
          y,
        },
        style: {
          zIndex: 50 - depth,
        },
        data: {
          panelist:
            interview.panel.find((p: any) => p.id === node.panelist_id)?.name ??
            "Panelist",
          question: node.question_text,
          answered: !!answer,
          interview_ended: node.interview_ended,
          answer: answer?.answer_text ?? "",
          feedback: answer
            ? {
                short: answer.feedback_short,
                long: answer.feedback_long,
              }
            : null,

          submitting: submittingMap[node.id] ?? false,
          disabled: true,
          //   onSubmit: (answerText: string) => submitAnswer(node.id, answerText),
        },
      });

      let childX = x;
      node.children.forEach((child: any) => {
        layout(child, childX, y + EFFECTIVE_Y_GAP, depth + 1);
        childX += child._subtreeWidth + X_GAP;
      });
    }

    let startX = 0;
    roots.forEach((root) => {
      layout(root, startX, 0, 0);
      startX += root._subtreeWidth + X_GAP * 2;
    });

    return result;
  }, [questions, interview, submittingMap]);

  const edges: Edge[] = useMemo(() => {
    return questions
      .filter((q) => q.parent_id)
      .map((q) => ({
        id: `${String(q.parent_id)}-${String(q.id)}`,
        source: String(q.parent_id),
        target: String(q.id),
      }));
  }, [questions]);

  /* ---------------- submit answer ---------------- */

  //   async function submitAnswer(questionId: string, answerText: string) {
  //     // mark submitting
  //     setSubmittingMap((prev) => ({ ...prev, [questionId]: true }));

  //     const res = await fetch("/api/interview/answer", {
  //       method: "POST",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify({
  //         interview_id: interviewId,
  //         question_id: questionId,
  //         answer_text: answerText,
  //       }),
  //     });

  //     if (res.ok) {
  //       await fetchInterview({ silent: true });
  //     }

  //     // unmark submitting
  //     setSubmittingMap((prev) => ({ ...prev, [questionId]: false }));
  //   }
  if (!authorized) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="w-full max-w-sm p-6 border rounded-lg bg-card space-y-4">
          <div className="text-lg font-semibold">Enter interview password</div>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded px-3 py-2"
            placeholder="Secret password"
          />

          <button
            onClick={() => setAuthorized(true)}
            disabled={!password}
            className="w-full bg-primary text-primary-foreground py-2 rounded disabled:opacity-50"
          >
            Submit
          </button>
        </div>
      </div>
    );
  }

  if (loading || !interview) {
    return <div className="p-6 text-muted">Loading interview…</div>;
  }

  /* ---------------- render ---------------- */

  return (
    <div className="h-full w-full flex flex-col relative">
      {/* 🌐 GLOBAL THINKING INDICATOR */}
      {globalThinking && (
        <div
          className="
            fixed top-6 right-6 z-[2000]
            bg-neutral-900 text-white px-4 py-3 rounded-lg shadow-lg
            flex items-center gap-2
            animate-pulse
            transition-opacity duration-300
          "
        >
          <span className="text-sm font-medium">
            Panel is thinking… <br />{" "}
            <span className="text-xs">
              {" "}
              (Takes upto 40 seconds, we are sorry for the delay)
            </span>
          </span>
          <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
        </div>
      )}

      {/* top bar */}
      <div className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between">
          <div>
            <div className="text-lg font-semibold">
              MBA Interview Simulation
            </div>
            <div className="text-sm text-neutral-500">
              {interview.mode} • Panel interview
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="font-semibold text-sm">Panel</div>
            <PanelistStrip panelists={interview.panel} />
          </div>
        </div>
      </div>

      {/* canvas */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        nodesDraggable={false}
        panOnDrag
        className="flex-1"
        minZoom={0.01}
        maxZoom={0.8}
      >
        <Background gap={24} />
        <Controls />
      </ReactFlow>
    </div>
  );
}
