import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import api from "../services/api.js";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

const API_URL = "/tasks";

const statusClass = {
  "To do": "bg-[#E2E8F0] text-[#64748B]",
  "In progress": "bg-[#DBEAFE] text-[#1D4ED8]",
  Done: "bg-[#DCFCE7] text-[#15803D]",
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const { selectedWorkspaceId, isLoading: isLoadingWorkspaces } = useWorkspace();
  const [request, setRequest] = useState({
    taskId: null,
    workspaceId: null,
    task: null,
    error: "",
  });

  useEffect(() => {
    if (!selectedWorkspaceId) return undefined;
    let isCurrentRequest = true;

    api
      .get(`${API_URL}/${taskId}`, {
        params: { workspaceId: selectedWorkspaceId },
      })
      .then(({ data }) => {
        if (isCurrentRequest) {
          setRequest({
            taskId,
            workspaceId: selectedWorkspaceId,
            task: data,
            error: "",
          });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequest({
            taskId,
            workspaceId: selectedWorkspaceId,
            task: null,
            error:
              requestError.response?.data?.message ??
              "Unable to load task details.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [taskId, selectedWorkspaceId]);

  const isCurrentTask =
    request.taskId === taskId &&
    request.workspaceId === selectedWorkspaceId;
  const task = isCurrentTask ? request.task : null;
  const error = isCurrentTask ? request.error : "";
  const loading = isLoadingWorkspaces || Boolean(selectedWorkspaceId) && !isCurrentTask;

  return (
    <main className="page-enter mx-auto max-w-4xl px-6 py-8 text-[#1E293B] lg:px-8">
      <Link
        to="/tasks"
        className="mb-6 inline-flex rounded-lg px-2 py-1 text-sm font-semibold text-[#24476A] transition hover:bg-[#FFFFFF]"
      >
        Back to tasks
      </Link>

      {loading ? (
        <p className="mt-5 text-sm text-[#64748B]">Loading task...</p>
      ) : !selectedWorkspaceId ? (
        <p className="mt-5 text-sm text-[#64748B]">Select a workspace to view this task.</p>
      ) : error ? (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">
          {error}
        </p>
      ) : task ? (
        <article className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-[0_12px_40px_rgba(0,0,0,.2)] sm:p-8">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold text-[#1E293B]">
              {task.title}
            </h1>
            <span
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold ${
                statusClass[task.status] ?? "bg-[#E2E8F0] text-[#64748B]"
              }`}
            >
              {task.status}
            </span>
          </div>

          {task.imageUrl && (
            <img
              src={task.imageUrl}
              alt={task.title}
              className="mb-6 max-h-[480px] w-full rounded-xl object-cover"
            />
          )}

          <dl className="grid gap-6 border-t border-[#E2E8F0] pt-5">
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#24476A]">
                Description
              </dt>
              <dd className="whitespace-pre-wrap text-sm leading-6 text-[#64748B]">
                {task.description || "No description provided."}
              </dd>
            </div>
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#24476A]">
                Owner
              </dt>
              <dd className="text-sm text-[#64748B]">
                {task.owner || "Unassigned"}
              </dd>
            </div>
          </dl>
        </article>
      ) : (
        <p className="mt-5 text-sm text-[#64748B]">Task not found.</p>
      )}
    </main>
  );
};

export default TaskDetails;
