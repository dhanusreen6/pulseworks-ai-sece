import { useEffect, useState } from "react";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

const Admin = () => {
  const { user } = useAuth();
  const { selectedWorkspace, isLoading: isLoadingWorkspaces } = useWorkspace();
  const [memberResult, setMemberResult] = useState({
    workspaceId: null,
    members: [],
    error: "",
  });
  const canManage =
    selectedWorkspace?.role === "Owner" || user?.role === "admin";

  useEffect(() => {
    if (!selectedWorkspace?._id || !canManage) {
      return undefined;
    }

    let active = true;
    api
      .get(`/workspaces/${selectedWorkspace._id}/members`)
      .then(({ data }) => {
        if (active) {
          setMemberResult({
            workspaceId: selectedWorkspace._id,
            members: data,
            error: "",
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setMemberResult({
            workspaceId: selectedWorkspace._id,
            members: [],
            error:
              requestError.response?.data?.message ??
              "Unable to load workspace members.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedWorkspace?._id, canManage]);

  const hasCurrentResult =
    memberResult.workspaceId === selectedWorkspace?._id;
  const members = hasCurrentResult ? memberResult.members : [];
  const isLoading = canManage && Boolean(selectedWorkspace?._id) && !hasCurrentResult;
  const error = hasCurrentResult ? memberResult.error : "";

  return (
    <main className="mx-auto max-w-[1000px] px-6 py-8 text-[#1E293B] lg:px-8">
      <header className="mb-7">
        <p className="mb-1 text-sm font-semibold text-[#24476A]">Workspace controls</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Admin</h1>
      </header>
      {isLoadingWorkspaces ? (
        <p className="text-sm text-[#64748B]">Loading workspace...</p>
      ) : !selectedWorkspace ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
          Create a workspace before managing workspace access.
        </p>
      ) : !canManage ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
          Workspace administration is available to the owner or an authorized administrator.
        </p>
      ) : (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{selectedWorkspace.name}</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                You have {selectedWorkspace.role === "Owner" ? "owner" : "administrator"} access.
              </p>
            </div>
            <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#24476A]">
              {selectedWorkspace.role}
            </span>
          </div>
          {error && <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}
          <h3 className="mb-3 text-sm font-semibold">Workspace members</h3>
          {isLoading ? (
            <p className="py-4 text-sm text-[#64748B]">Loading members...</p>
          ) : members.length ? (
            <ul className="divide-y divide-[#E2E8F0]">
              {members.map((member) => (
                <li key={member._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium">{member.name}</p>
                    <p className="text-sm text-[#64748B]">{member.email}</p>
                  </div>
                  <span className="text-sm text-[#64748B]">{member.role}</span>
                </li>
              ))}
            </ul>
          ) : !error ? (
            <p className="py-4 text-sm text-[#64748B]">No workspace members found.</p>
          ) : null}
        </section>
      )}
    </main>
  );
};

export default Admin;
