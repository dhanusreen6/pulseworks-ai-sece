import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const userSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Enter a username.")
    .refine(
      (username) => !/^\d+$/.test(username),
      "Username cannot contain only numbers."
    ),
  email: z.string().trim().email("Enter a valid email address."),
  phonenumber: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, "Enter a phone number with exactly 10 digits."),
});

const UserForm = ({ user, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: user?.username ?? "",
      email: user?.email ?? "",
      phonenumber: user?.phonenumber ?? "",
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="page-enter mx-auto mb-8 w-full max-w-[880px] rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-8 py-7 shadow-[0_12px_40px_rgba(0,0,0,.2)] max-sm:px-5"
      noValidate
    >
      <div className="mb-6 border-b border-[#E2E8F0] pb-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#24476A]">{user ? "Update" : "Create"}</p>
        <h2 className="text-xl font-bold text-[#1E293B]">{user ? "Edit user" : "New user"}</h2>
      </div>

      <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#1E293B]">
          <span>Username</span>
          <input
            {...register("username")}
            aria-invalid={Boolean(errors.username)}
            aria-describedby={errors.username ? "user-username-error" : undefined}
            placeholder="Enter username"
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:border-[#24476A] focus:bg-[#FFFFFF] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15 aria-invalid:border-rose-500"
          />
          {errors.username && (
            <span className="text-[13px] text-[#b42318]" id="user-username-error" role="alert">
              {errors.username.message}
            </span>
          )}
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#1E293B]">
          <span>Email</span>
          <input
            type="email"
            {...register("email")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "user-email-error" : undefined}
            placeholder="name@college.edu"
            className="min-h-12 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-[13px] py-[11px] text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
          />
          {errors.email && (
            <span className="text-[13px] text-[#b42318]" id="user-email-error" role="alert">
              {errors.email.message}
            </span>
          )}
        </label>

        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#1E293B]">
          <span>Phone number</span>
          <input
            type="tel"
            maxLength={10}
            {...register("phonenumber")}
            aria-invalid={Boolean(errors.phonenumber)}
            aria-describedby={errors.phonenumber ? "user-phone-error" : undefined}
            placeholder="10-digit phone number"
            className="min-h-12 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-[13px] py-[11px] text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
          />
          {errors.phonenumber && (
            <span className="text-[13px] text-[#b42318]" id="user-phone-error" role="alert">
              {errors.phonenumber.message}
            </span>
          )}
        </label>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 max-sm:flex-col-reverse max-sm:items-stretch">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[54px] min-w-[196px] cursor-pointer rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] text-[15px] font-bold text-[#1E293B] transition hover:border-[#CBD5E1] hover:bg-[#EFF6FF] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#24476A] max-sm:w-full"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[54px] min-w-[196px] cursor-pointer rounded-xl bg-[#24476A] hover:bg-[#1E3A5F] text-[15px] font-bold text-[#FFFFFF] shadow-[0_8px_24px_rgba(36,71,106,.2)] transition duration-150 hover:shadow-[0_10px_28px_rgba(36,71,106,.32)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#24476A] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none max-sm:w-full"
        >
          {isSubmitting ? "Saving..." : user ? "Save changes" : "Save user"}
        </button>
      </div>
    </form>
  );
};

export default UserForm;