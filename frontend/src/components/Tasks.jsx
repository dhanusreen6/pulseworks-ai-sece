import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import api from "../services/api.js";
import socket from "../services/socket.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useWorkspace } from "../context/WorkspaceContext.jsx";
import TaskForm from "./TaskForm.jsx";

const API_URL = "/tasks";
const statusFilters = [
  { label: "All", value: "All" },
  { label: "To do", value: "To do" },
  { label: "Doing", value: "In progress" },
  { label: "Done", value: "Done" },
];
const buttonClass =
  "inline-flex h-11 items-center rounded-xl bg-[#24476A] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-60";

const Tasks = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();
  const { user } = useAuth();
  const {
    workspaces,
    selectedWorkspace,
    selectedWorkspaceId,
    setSelectedWorkspaceId,
    createWorkspace,
    loadWorkspaces,
    isLoading: isLoadingWorkspaces,
    error: workspaceError,
  } = useWorkspace();
  const [statusFilter, setStatusFilter] = useState("All");
  const [taskResult, setTaskResult] = useState({
    workspaceId: null,
    tasks: [],
    error: "",
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [error, setError] = useState("");
  const [socketError, setSocketError] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);

  useEffect(() => {
    if (!selectedWorkspaceId) return undefined;

    let active = true;
    api
      .get(API_URL, { params: { workspaceId: selectedWorkspaceId } })
      .then(({ data }) => {
        if (active) {
          setTaskResult({ workspaceId: selectedWorkspaceId, tasks: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (active) {
          setTaskResult({
            workspaceId: selectedWorkspaceId,
            tasks: [],
            error:
              requestError.response?.data?.message ??
              "Unable to load tasks. Check that the API server is running.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedWorkspaceId]);

  useEffect(() => {
    if (!selectedWorkspaceId || !user) return undefined;

    const joinWorkspace = () => {
      socket.emit(
        "join_workspace",
        { workspaceId: selectedWorkspaceId },
        (response) => {
          setSocketError(
            response?.success
              ? ""
              : response?.message ?? "Unable to join workspace updates."
          );
        }
      );
    };
    const onConnectError = () => {
      setSocketError("Real-time updates are unavailable. Check the backend connection.");
    };
    const onDisconnect = (reason) => {
      if (reason !== "io client disconnect") {
        setSocketError("Real-time connection lost. Reconnecting...");
      }
    };
    const isCurrentWorkspace = (payload) =>
      String(payload?.workspaceId ?? "") === selectedWorkspaceId;
    const addTask = (payload) => {
      if (!isCurrentWorkspace(payload) || !payload.task) return;
      setTaskResult((current) => {
        if (current.workspaceId !== selectedWorkspaceId) return current;
        const tasks = current.tasks.filter((task) => task._id !== payload.task._id);
        return {
          workspaceId: selectedWorkspaceId,
          tasks: [payload.task, ...tasks],
          error: "",
        };
      });
    };
    const updateTask = (payload) => {
      if (!isCurrentWorkspace(payload) || !payload.task) return;
      setTaskResult((current) => {
        if (current.workspaceId !== selectedWorkspaceId) return current;
        const exists = current.tasks.some((task) => task._id === payload.task._id);
        return {
          workspaceId: selectedWorkspaceId,
          tasks: exists
            ? current.tasks.map((task) =>
                task._id === payload.task._id ? payload.task : task
              )
            : [payload.task, ...current.tasks],
          error: "",
        };
      });
    };
    const removeTask = (payload) => {
      if (!isCurrentWorkspace(payload)) return;
      setTaskResult((current) => ({
        workspaceId: selectedWorkspaceId,
        tasks:
          current.workspaceId === selectedWorkspaceId
            ? current.tasks.filter((task) => task._id !== payload.taskId)
            : current.tasks,
        error: "",
      }));
    };

    socket.on("connect", joinWorkspace);
    socket.on("connect_error", onConnectError);
    socket.on("disconnect", onDisconnect);
    socket.on("task_created", addTask);
    socket.on("task_updated", updateTask);
    socket.on("task_deleted", removeTask);

    if (socket.connected) joinWorkspace();

    return () => {
      if (socket.connected) {
        socket.emit("leave_workspace", { workspaceId: selectedWorkspaceId });
      }
      socket.off("connect", joinWorkspace);
      socket.off("connect_error", onConnectError);
      socket.off("disconnect", onDisconnect);
      socket.off("task_created", addTask);
      socket.off("task_updated", updateTask);
      socket.off("task_deleted", removeTask);
    };
  }, [selectedWorkspaceId, user]);

  const closeForm = () => {
    setEditingTask(null);
    setIsFormOpen(false);
  };

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setError("");
    setIsCreatingWorkspace(true);

    try {
      await createWorkspace(workspaceName);
      setWorkspaceName("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to create workspace."
      );
    } finally {
      setIsCreatingWorkspace(false);
    }
  };

  const handleSave = async (formData) => {
    if (!selectedWorkspaceId) return;
    setError("");

    try {
      const requestBody = new FormData();
      ["title", "description", "status", "owner"].forEach((field) => {
        requestBody.append(field, formData[field] ?? "");
      });
      requestBody.append("workspaceId", selectedWorkspaceId);
      if (formData.image?.[0]) {
        requestBody.append("image", formData.image[0]);
      }

      if (editingTask) {
        const { data } = await api.put(
          `${API_URL}/${editingTask._id}`,
          requestBody,
          { params: { workspaceId: selectedWorkspaceId } }
        );
        setTaskResult((current) => ({
          workspaceId: selectedWorkspaceId,
          tasks:
            current.workspaceId === selectedWorkspaceId
              ? current.tasks.map((task) =>
                  task._id === data.task._id ? data.task : task
                )
              : [],
          error: "",
        }));
      } else {
        const { data } = await api.post(API_URL, requestBody);
        setTaskResult((current) => ({
          workspaceId: selectedWorkspaceId,
          tasks: [
            data,
            ...(current.workspaceId === selectedWorkspaceId ? current.tasks : []),
          ],
          error: "",
        }));
      }

      closeForm();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ??
          requestError.response?.data?.error ??
          "Unable to save the task."
      );
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setError("");

    try {
      await api.delete(`${API_URL}/${task._id}`, {
        params: { workspaceId: selectedWorkspaceId },
      });
      setTaskResult((current) => ({
        workspaceId: selectedWorkspaceId,
        tasks:
          current.workspaceId === selectedWorkspaceId
            ? current.tasks.filter((item) => item._id !== task._id)
            : [],
        error: "",
      }));
      if (editingTask?._id === task._id) closeForm();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ??
          requestError.response?.data?.error ??
          "Unable to delete the task."
      );
    }
  };

  const hasCurrentTaskResult = taskResult.workspaceId === selectedWorkspaceId;
  const tasks = hasCurrentTaskResult ? taskResult.tasks : [];
  const loading = Boolean(selectedWorkspaceId) && !hasCurrentTaskResult;
  const taskError = error || (hasCurrentTaskResult ? taskResult.error : "");
  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;
    const matchesSearch = [
      task.title,
      task.description,
      task.owner,
      task.status,
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(searchQuery)
    );

    return matchesStatus && matchesSearch;
  });

  const statusClass = {
    "To do": "bg-[#E2E8F0] text-[#64748B]",
    "In progress": "bg-[#DBEAFE] text-[#1D4ED8]",
    Done: "bg-[#DCFCE7] text-[#15803D]",
  };

  return (
    <main className="mx-auto max-w-[1600px] px-5 py-7 text-[#1E293B] sm:px-7 lg:px-8">
      {location.state?.loginSuccess && (
        <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700" role="status">
          Login successful. Welcome to PulseWorks AI.
        </p>
      )}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-semibold text-[#24476A]">Workspace dashboard</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tasks</h1>
        </div>
        {selectedWorkspace && (
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-[#64748B]">
              Workspace
              <select
                aria-label="Select workspace"
                value={selectedWorkspaceId}
                disabled={workspaces.length < 2}
                onChange={(event) => {
                  setError("");
                  closeForm();
                  setSelectedWorkspaceId(event.target.value);
                }}
                className="h-10 min-w-48 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#1E293B] focus:border-[#24476A] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15 disabled:cursor-default disabled:opacity-80"
              >
                {workspaces.map((workspace) => (
                  <option key={workspace._id} value={workspace._id}>
                    {workspace.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="pb-1">
              <p className="font-semibold">{selectedWorkspace.name}</p>
              <p className="text-xs text-[#64748B]">{selectedWorkspace.role}</p>
            </div>
            {!isFormOpen && (
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setIsFormOpen(true);
                }}
                className={buttonClass}
              >
                + New Task
              </button>
            )}
          </div>
        )}
      </header>

      {workspaceError && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">
          <p>{workspaceError}</p>
          <button type="button" onClick={() => loadWorkspaces()} className="mt-2 font-semibold underline">
            Retry
          </button>
        </div>
      )}
      {taskError && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {taskError}
        </p>
      )}
      {socketError && (
        <p role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {socketError}
        </p>
      )}

      {isLoadingWorkspaces ? (
        <p className="text-sm text-[#64748B]">Loading workspaces...</p>
      ) : !workspaceError && !selectedWorkspace ? (
        <section className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold">Create a workspace</h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Create a workspace before adding tasks.
          </p>
          <form onSubmit={handleCreateWorkspace} className="mt-6 flex flex-col gap-4 sm:flex-row">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-medium">
              Workspace name
              <input
                type="text"
                required
                maxLength={100}
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                placeholder="e.g. Product team"
                className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#24476A] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15"
              />
            </label>
            <button type="submit" disabled={isCreatingWorkspace || !workspaceName.trim()} className={`${buttonClass} self-end`}>
              {isCreatingWorkspace ? "Creating..." : "Create Workspace"}
            </button>
          </form>
        </section>
      ) : selectedWorkspace ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0">
            {isFormOpen && (
              <TaskForm
                key={editingTask?._id ?? `${selectedWorkspaceId}-new`}
                task={editingTask}
                ownerName={user?.name}
                onSubmit={handleSave}
                onCancel={closeForm}
              />
            )}

            {!isFormOpen && (
              <>
                <div className="mb-6 flex flex-wrap gap-2" aria-label="Filter tasks by status">
                  {statusFilters.map(({ label, value }) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={statusFilter === value}
                      onClick={() => setStatusFilter(value)}
                      className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                        statusFilter === value
                          ? "border-[#24476A] bg-[#EFF6FF] font-semibold text-[#24476A]"
                          : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <p className="text-sm text-[#64748B]">Loading tasks...</p>
                ) : tasks.length > 0 && filteredTasks.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                    {filteredTasks.map((task) => (
                      <article key={task._id} className="flex min-h-[158px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                        {task.imageUrl && (
                          <Link to={`/tasks/${task._id}`} aria-label={`View ${task.title} image`}>
                            <img src={task.imageUrl} alt={task.title} className="mb-4 h-40 w-full rounded-xl object-cover" />
                          </Link>
                        )}
                        <Link to={`/tasks/${task._id}`} aria-label={`View details for ${task.title}`} className="group flex flex-1 flex-col rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#24476A]">
                          <h2 className="mb-3 text-base font-semibold group-hover:text-[#24476A] group-hover:underline">{task.title}</h2>
                          <span className={`mb-3 w-fit rounded-full px-3 py-1 text-xs font-semibold ${statusClass[task.status] ?? "bg-[#E2E8F0] text-[#64748B]"}`}>
                            {task.status}
                          </span>
                          {task.description && <p className="mb-3 line-clamp-2 text-sm text-[#64748B]">{task.description}</p>}
                          <p className="mt-auto text-sm text-[#64748B]">Owner: {task.owner || "Unassigned"}</p>
                        </Link>
                        <div className="mt-3 flex justify-end gap-2">
                          <button type="button" onClick={() => { setEditingTask(task); setIsFormOpen(true); }} className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#24476A] hover:bg-[#EFF6FF]">
                            Edit
                          </button>
                          <button type="button" onClick={() => handleDelete(task)} className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100">
                            Delete
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  !taskError && (
                    <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B]">
                      {tasks.length > 0 ? "No tasks match these filters." : "No tasks in this workspace yet. Create one to get started."}
                    </p>
                  )
                )}
              </>
            )}
          </section>

          <aside className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm" aria-labelledby="activity-feed-title">
            <h2 className="font-semibold" id="activity-feed-title">Activity feed</h2>
            <p className="mt-1 text-xs text-[#64748B]">{selectedWorkspace.name}</p>
            <div className="mt-5 border-t border-[#E2E8F0] pt-5">
              <p className="text-sm font-medium">No activity yet</p>
              <p className="mt-1 text-sm text-[#64748B]">
                Workspace activity will appear here when available.
              </p>
            </div>
          </aside>
        </div>
      ) : null}
    </main>
  );
};

export default Tasks;
