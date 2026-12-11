import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

const Navbar = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const searchValue = searchParams.get("q") ?? "";

  const handleSearchChange = (event) => {
    const value = event.target.value;

    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams);
      if (value) {
        nextParams.set("q", value);
      } else {
        nextParams.delete("q");
      }
      return nextParams;
    }, { replace: true });
  };

  const handleLogout = async () => {
    setLogoutError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(
        error.response?.data?.message ?? "Unable to log out. Please try again."
      );
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#E2E8F0] bg-[#FFFFFF]/90 px-6 backdrop-blur-xl max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:px-4 max-sm:py-3">
      <Link to="/" className="flex items-center gap-3 no-underline">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#24476A] text-sm font-bold text-[#FFFFFF] shadow-[0_0_24px_rgba(36,71,106,.32)]">PW</span>
        <span>
          <span className="block text-[15px] font-bold leading-tight text-[#1E293B]">PulseWorks</span>
          <span className="block text-[11px] font-medium text-[#64748B]">AI Workspace</span>
        </span>
      </Link>
      <label className="relative w-full max-w-[420px] max-sm:max-w-none">
        <span className="sr-only">Search tasks</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B]" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path strokeLinecap="round" d="M20 20l-4-4"/></svg>
        <input
          type="search"
          value={searchValue}
          onChange={handleSearchChange}
          placeholder="Search tasks..."
          className="h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] pl-10 pr-4 text-sm text-[#1E293B] placeholder:text-[#64748B] transition focus:border-[#24476A] focus:bg-[#FFFFFF] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15"
        />
      </label>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Activity feed" title="See the activity feed on the Tasks page" className="grid h-9 w-9 place-items-center rounded-xl border border-[#E2E8F0] text-[#64748B] transition hover:border-[#CBD5E1] hover:bg-[#FFFFFF]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 11-6 0"/></svg>
        </button>
        <Link to="/settings" className="flex min-w-0 items-center gap-2 rounded-xl p-1.5 no-underline hover:bg-[#F8FAFC]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EFF6FF] text-sm font-bold text-[#24476A]" aria-hidden="true">
            {(user?.name ?? user?.email ?? "U").slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block max-w-[140px] truncate text-xs font-semibold text-[#1E293B]">{user?.name ?? "Account"}</span>
            <span className="block max-w-[140px] truncate text-[11px] text-[#64748B]">{user?.email}</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="h-9 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#1E293B] transition hover:border-[#CBD5E1] hover:bg-[#EFF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A]"
        >
          Log out
        </button>
      </div>
      {logoutError && (
        <p className="text-xs text-rose-700 max-sm:w-full" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  );
};

export default Navbar;