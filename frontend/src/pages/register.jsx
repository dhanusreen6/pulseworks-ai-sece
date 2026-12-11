import { Link } from "react-router";
import { useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import api from "../services/api.js";

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  confirmPassword: z.string().min(1, "Please confirm your password."),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

const Register = () => {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post("/auth/signup", {
          username: values.name,
          email: values.email,
          password: values.password,
      });

      if (!data.user) {
        throw new Error("The signup response did not include a user.");
      }

      navigate("/login", { replace: true, state: { signupSuccess: true } });
    } catch (error) {
      setError("root", {
        type: "server",
        message: error.response?.data?.message ??
          (error.request
            ? "Unable to reach the signup service. Make sure the backend is running."
            : error.message),
      });
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-[#FFFFFF] px-4 py-8 text-[#1E293B]">
      <section
        className="page-enter w-full max-w-[420px] rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF]/95 px-8 py-8 shadow-[0_24px_80px_rgba(0,0,0,.4),0_0_50px_rgba(36,71,106,.08)] backdrop-blur-xl max-[420px]:px-5"
        aria-labelledby="register-title"
      >
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#24476A] text-sm font-bold text-[#FFFFFF] shadow-[0_0_30px_rgba(36,71,106,.32)]">PW</div>
          <h1 className="text-xl font-bold tracking-tight text-[#1E293B]" id="register-title">Create your account</h1>
          <p className="mt-1 text-sm text-[#64748B]">Join PulseWorks AI</p>
        </div>
        <form className="flex flex-col gap-[26px]" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-name">
            <span>Name</span>
            <input
              id="register-name"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
              {...register("name")}
            />
            {errors.name && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="register-name-error" role="alert">
                {errors.name.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-email">
            <span>Email</span>
            <input
              id="register-email"
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
              {...register("email")}
            />
            {errors.email && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="register-email-error" role="alert">
                {errors.email.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-password">
            <span>Password</span>
            <input
              id="register-password"
              type="password"
              placeholder="**********"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "register-password-error" : undefined}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
              {...register("password")}
            />
            {errors.password && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="register-password-error" role="alert">
                {errors.password.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-confirm-password">
            <span>Confirm password</span>
            <input
              id="register-confirm-password"
              type="password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "register-confirm-password-error" : undefined}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="register-confirm-password-error" role="alert">
                {errors.confirmPassword.message}
              </span>
            )}
          </label>
          <button
            className="-mt-px min-h-[52px] rounded-xl bg-[#24476A] hover:bg-[#1E3A5F] text-[15px] font-bold text-[#FFFFFF] shadow-[0_8px_24px_rgba(36,71,106,.22)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(36,71,106,.35)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#24476A] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none"
            type="submit"
            disabled={isSubmitting}
          >
            Sign up
          </button>
          {errors.root && <p className="m-0 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] leading-[1.4] text-rose-700" role="alert">{errors.root.message}</p>}
        </form>
        <p className="mt-[31px] mb-0 text-center text-sm leading-6 text-[#64748B]">
          Already have an account? <Link className="ml-1 font-semibold text-[#24476A] no-underline hover:text-[#1E293B] hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#24476A]" to="/login">Login</Link>
        </p>
      </section>
    </main>
  );
};

export default Register;
