"use client";

import { useEffect, useState } from "react";

type InterviewRow = {
  interview_id: string;
  mode: string;
  created_at: string;
  user_name: string | null;
  user_email: string | null;
  question_count: number;
};

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export default function AdminInterviewsPage() {
  const [password, setPassword] = useState("");
  const [authorized, setAuthorized] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [interviews, setInterviews] = useState<InterviewRow[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const pageSize = 20;

  async function fetchInterviews(page: number) {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/interview/admin/list?page=${page}&pageSize=${pageSize}`,
        {
          headers: {
            Authorization: `Bearer ${password}`,
          },
        },
      );

      if (!res.ok) {
        if (res.status === 401) {
          setAuthorized(false);
          setError("Invalid admin password");
          return;
        }
        throw new Error("Failed to fetch");
      }

      const json = await res.json();
      setInterviews(json.interviews);
      setPagination(json.pagination);
    } catch (e) {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  /* ---------- Password gate ---------- */

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-full max-w-sm border rounded-lg p-6 space-y-4 bg-card">
          <h1 className="text-lg font-semibold">Admin Access</h1>

          <input
            type="password"
            placeholder="Admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded px-3 py-2"
          />

          {error && <div className="text-sm text-red-500">{error}</div>}

          <button
            onClick={() => {
              setAuthorized(true);
              fetchInterviews(1);
            }}
            disabled={!password}
            className="w-full bg-primary text-primary-foreground py-2 rounded disabled:opacity-50"
          >
            Enter
          </button>
        </div>
      </div>
    );
  }

  /* ---------- Data table ---------- */

  return (
    <div className="p-8 space-y-6">
      <h1 className="text-xl font-semibold">All Interviews</h1>

      {loading && <div className="text-sm text-muted">Loading…</div>}

      {error && <div className="text-sm text-red-500">{error}</div>}

      {!loading && interviews.length === 0 && (
        <div className="text-sm text-muted">No interviews found</div>
      )}

      {interviews.length > 0 && (
        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-3">User</th>
                <th className="text-left p-3">Email</th>
                <th className="text-left p-3">Mode</th>
                <th className="text-left p-3">Questions</th>
                <th className="text-left p-3">Created</th>
                <th className="text-left p-3">Interview ID</th>
              </tr>
            </thead>
            <tbody>
              {interviews.map((i) => (
                <tr
                  key={i.interview_id}
                  className="border-t cursor-pointer hover:bg-muted/50"
                  onClick={() => {
                    window.open(
                      `${window.location.pathname}/${i.interview_id}`,
                      "_blank",
                    );
                  }}
                >
                  <td className="p-3">{i.user_name ?? "—"}</td>
                  <td className="p-3">{i.user_email ?? "—"}</td>
                  <td className="p-3 capitalize">{i.mode}</td>
                  <td className="p-3">{i.question_count}</td>
                  <td className="p-3">
                    {new Date(i.created_at).toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-xs">{i.interview_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && (
        <div className="flex items-center justify-between text-sm">
          <div>
            Page {pagination.page} of {pagination.totalPages} ·{" "}
            {pagination.total} total
          </div>

          <div className="flex gap-2">
            <button
              disabled={!pagination.hasPrev}
              onClick={() => fetchInterviews(pagination.page - 1)}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Prev
            </button>
            <button
              disabled={!pagination.hasNext}
              onClick={() => fetchInterviews(pagination.page + 1)}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
