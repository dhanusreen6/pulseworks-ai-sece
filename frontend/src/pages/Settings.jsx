import { useAuth } from "../context/AuthContext.jsx";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

const Settings = () => {
  const { user } = useAuth();
  const { workspaces, selectedWorkspace } = useWorkspace();

  return (
    <main className="mx-auto max-w-[1000px] px-6 py-8 text-[#1E293B] lg:px-8">
      <header className="mb-7">
        <p className="mb-1 text-sm font-semibold text-[#24476A]">Your account</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
      </header>
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Profile</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-[#64748B]">Name</dt>
            <dd className="mt-1 font-medium">{user?.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-[#64748B]">Email</dt>
            <dd className="mt-1 break-all font-medium">{user?.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-[#64748B]">Account role</dt>
            <dd className="mt-1 font-medium">{user?.role ?? "Member"}</dd>
          </div>
          <div>
            <dt className="text-sm text-[#64748B]">Workspaces</dt>
            <dd className="mt-1 font-medium">
              {workspaces.length}
              {selectedWorkspace ? ` · Current: ${selectedWorkspace.name}` : ""}
            </dd>
          </div>
        </dl>
      </section>
      <section className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <h2 className="text-lg font-semibold">Account settings</h2>
        <p className="mt-2 text-sm text-[#64748B]">
          Your account is secured using your existing PulseWorks sign-in session.
        </p>
      </section>
    </main>
  );
};

export default Settings;
