import { Link, useLocation, useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthenticatedUser } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post("/auth/login", {
          email: values.email,
          password: values.password,
      });

      if (!data.user || typeof data.token !== "string" || !data.token) {
        throw new Error("The login response did not include a user and token.");
      }

      localStorage.setItem("token", data.token);
      setAuthenticatedUser(data.user);
      const destination = location.state?.from?.pathname ?? "/tasks";
      navigate(destination, { replace: true, state: { loginSuccess: true } });
    } catch (error) {
      setError("root", {
        type: "server",
        message: error.response?.data?.message ??
          (error.request
            ? "Unable to reach the login service. Make sure the backend is running."
            : error.message),
      });
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-[#FFFFFF] px-4 py-8 text-[#1E293B]">
      <section
        className="page-enter w-full max-w-[420px] rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF]/95 px-8 py-8 shadow-[0_24px_80px_rgba(0,0,0,.4),0_0_50px_rgba(36,71,106,.08)] backdrop-blur-xl max-[420px]:px-5"
        aria-labelledby="login-title"
      >
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#24476A] text-sm font-bold text-[#FFFFFF] shadow-[0_0_30px_rgba(36,71,106,.32)]">PW</div>
          <h1 className="text-xl font-bold tracking-tight text-[#1E293B]" id="login-title">Welcome back</h1>
          <p className="mt-1 text-sm text-[#64748B]">Sign in to PulseWorks AI</p>
        </div>
        {location.state?.signupSuccess && (
          <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700" role="status">
            Account created successfully. You can now log in.
          </p>
        )}
        <form className="flex flex-col gap-[26px]" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="flex flex-col gap-1 text-sm" htmlFor="login-email">
            <span>Email</span>
            <input
              id="login-email"
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
              {...register("email")}
            />
            {errors.email && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="login-email-error" role="alert">
                {errors.email.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="login-password">
            <span>Password</span>
            <input
              id="login-password"
              type="password"
              placeholder="**********"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
              {...register("password")}
            />
            {errors.password && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="login-password-error" role="alert">
                {errors.password.message}
              </span>
            )}
          </label>
          <button
            className="-mt-px min-h-[52px] rounded-xl bg-[#24476A] hover:bg-[#1E3A5F] text-[15px] font-bold text-[#FFFFFF] shadow-[0_8px_24px_rgba(36,71,106,.22)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(36,71,106,.35)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#24476A] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none"
            type="submit"
            disabled={isSubmitting}
          >
            Log in
          </button>
          {errors.root && <p className="m-0 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] leading-[1.4] text-rose-700" role="alert">{errors.root.message}</p>}
        </form>
        <p className="mt-[31px] mb-0 text-center text-sm leading-6 text-[#64748B]">
          Don&apos;t have an account? <Link className="ml-1 font-semibold text-[#24476A] no-underline hover:text-[#1E293B] hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#24476A]" to="/signup">Sign up</Link>
        </p>
      </section>
    </main>
  );
};

export default Login;
