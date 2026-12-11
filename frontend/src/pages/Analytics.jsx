import { useEffect, useState } from "react";
import api from "../services/api.js";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

const Analytics = () => {
  const { selectedWorkspace, isLoading: isLoadingWorkspaces } = useWorkspace();
  const [taskResult, setTaskResult] = useState({
    workspaceId: null,
    tasks: [],
    error: "",
  });

  useEffect(() => {
    if (!selectedWorkspace?._id) return undefined;

    let active = true;
    api
      .get("/tasks", { params: { workspaceId: selectedWorkspace._id } })
      .then(({ data }) => {
        if (active) {
          setTaskResult({
            workspaceId: selectedWorkspace._id,
            tasks: data,
            error: "",
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setTaskResult({
            workspaceId: selectedWorkspace._id,
            tasks: [],
            error:
              requestError.response?.data?.message ?? "Unable to load analytics.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedWorkspace?._id]);

  const hasCurrentResult =
    taskResult.workspaceId === selectedWorkspace?._id;
  const tasks = hasCurrentResult ? taskResult.tasks : [];
  const isLoading = Boolean(selectedWorkspace?._id) && !hasCurrentResult;
  const error = hasCurrentResult ? taskResult.error : "";
  const total = tasks.length;
  const todo = tasks.filter((task) => task.status === "To do").length;
  const inProgress = tasks.filter((task) => task.status === "In progress").length;
  const completed = tasks.filter((task) => task.status === "Done").length;
  const completion = total ? Math.round((completed / total) * 100) : 0;
  const cards = [
    ["Total tasks", total],
    ["To do", todo],
    ["In progress", inProgress],
    ["Completed", completed],
    ["Completion", `${completion}%`],
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 text-[#1E293B] lg:px-8">
      <header className="mb-7">
        <p className="mb-1 text-sm font-semibold text-[#24476A]">Workspace overview</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Analytics</h1>
        {selectedWorkspace && (
          <p className="mt-2 text-sm text-[#64748B]">{selectedWorkspace.name}</p>
        )}
      </header>
      {error && <p className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}
      {isLoadingWorkspaces ? (
        <p className="text-sm text-[#64748B]">Loading workspace...</p>
      ) : !selectedWorkspace ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
          Create a workspace to see task analytics.
        </p>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Task analytics">
            {cards.map(([label, value]) => (
              <article key={label} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-[#64748B]">{label}</p>
                <p className="mt-2 text-3xl font-bold">{isLoading ? "…" : value}</p>
              </article>
            ))}
          </section>
          <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-3 flex justify-between text-sm">
              <h2 className="font-semibold">Task completion</h2>
              <span className="text-[#64748B]">{completion}%</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]"
              role="progressbar"
              aria-label="Task completion percentage"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={completion}
            >
              <div className="h-full rounded-full bg-[#24476A]" style={{ width: `${completion}%` }} />
            </div>
          </section>
        </>
      )}
    </main>
  );
};

export default Analytics;
