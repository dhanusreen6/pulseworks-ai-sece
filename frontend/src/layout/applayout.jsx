import { NavLink, Outlet } from "react-router";
import Navbar from "../components/Navbar.jsx";
import { WorkspaceProvider } from "../context/WorkspaceContext.jsx";

const LayoutContent = () => {
  const navLinkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all ${
      isActive
        ? "bg-[#EFF6FF] text-[#24476A] shadow-[0_0_24px_rgba(36,71,106,.08)]"
        : "text-[#64748B] hover:bg-[#FFFFFF] hover:text-[#1E293B]"
    }`;

  return (
    <div className="min-h-[100dvh] bg-[#FFFFFF] text-[#1E293B]">
      <Navbar />
      <div className="flex min-h-[calc(100dvh-72px)] max-md:flex-col">
        <aside className="fixed bottom-0 left-0 top-[72px] z-20 w-[232px] border-r border-[#E2E8F0] bg-[#F8FAFC] px-4 py-5 max-md:top-auto max-md:w-full max-md:border-r-0 max-md:border-t max-md:px-3 max-md:py-2">
          <nav aria-label="Main navigation" className="flex flex-col gap-1 max-md:flex-row max-md:justify-around">
            <NavLink to="/tasks" className={navLinkClass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12h14V7a2 2 0 00-2-2h-2M9 3h6v4H9V3zm0 8h6m-6 4h6" /></svg>
              <span className="max-md:hidden">Tasks</span>
            </NavLink>
            <NavLink to="/analytics" className={navLinkClass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8v-6m4 6V4" /></svg>
              <span className="max-md:hidden">Analytics</span>
            </NavLink>
            <NavLink to="/settings" className={navLinkClass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zm8 3.5-.9-.5a7.5 7.5 0 00-.5-1.3l.3-1-1.5-1.5-1 .3a7.5 7.5 0 00-1.3-.5L14.5 6h-2l-.5 1.5a7.5 7.5 0 00-1.3.5l-1-.3-1.5 1.5.3 1a7.5 7.5 0 00-.5 1.3L6.5 12v2l1.5.5a7.5 7.5 0 00.5 1.3l-.3 1 1.5 1.5 1-.3a7.5 7.5 0 001.3.5l.5 1.5h2l.5-1.5a7.5 7.5 0 001.3-.5l1 .3 1.5-1.5-.3-1a7.5 7.5 0 00.5-1.3L20 14z" /></svg>
              <span className="max-md:hidden">Settings</span>
            </NavLink>
            <NavLink to="/admin" className={navLinkClass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3 4.5 6v5c0 5 3.2 8.3 7.5 10 4.3-1.7 7.5-5 7.5-10V6L12 3zm-3 9 2 2 4-4" /></svg>
              <span className="max-md:hidden">Admin</span>
            </NavLink>
            <NavLink to="/assistant" className={navLinkClass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.36-6.36-1.42 1.42M7.06 16.94l-1.42 1.42m12.72 0-1.42-1.42M7.06 7.06 5.64 5.64M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" /></svg>
              <span className="max-md:hidden">AI Assistant</span>
            </NavLink>
            <NavLink to="/user" className={navLinkClass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2m7-10a4 4 0 100-8 4 4 0 000 8zm13 10v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>
              <span className="max-md:hidden">Users</span>
            </NavLink>
          </nav>
        </aside>
        <div className="ml-[232px] min-w-0 flex-1 overflow-x-hidden max-md:mb-[64px] max-md:ml-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

const AppLayout = () => (
  <WorkspaceProvider>
    <LayoutContent />
  </WorkspaceProvider>
);

export default AppLayout;
