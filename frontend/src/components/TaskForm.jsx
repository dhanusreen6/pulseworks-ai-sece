import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be 3-120 characters.")
    .max(120, "Title must be 3-120 characters."),
  description: z.string(),
  status: z.enum(["To do", "In progress", "Done"]),
  owner: z.string().trim().min(1, "Enter a task owner."),
  image: z.any().optional(),
});

const TaskForm = ({ task, ownerName = "", onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "To do",
      owner: task?.owner ?? ownerName,
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="page-enter mx-auto mb-8 w-full max-w-[880px] rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-8 py-7 shadow-[0_12px_40px_rgba(0,0,0,.2)] max-sm:px-5"
      noValidate
    >
      <div className="mb-6 border-b border-[#E2E8F0] pb-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#24476A]">{task ? "Update" : "Create"}</p>
        <h2 className="text-xl font-bold text-[#1E293B]">{task ? "Edit task" : "New task"}</h2>
      </div>

      <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#1E293B]">
          <span>Title</span>
          <input
            {...register("title")}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "task-title-error" : undefined}
            placeholder="Enter task title"
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:border-[#24476A] focus:bg-[#FFFFFF] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15 aria-invalid:border-rose-500"
          />
          {errors.title && (
            <span className="text-[13px] text-[#b42318]" id="task-title-error" role="alert">
              {errors.title.message}
            </span>
          )}
        </label>

        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#1E293B]">
          <span>Description</span>
          <textarea
            {...register("description")}
            rows={3}
            placeholder="Add a description"
            className="min-h-[82px] w-full resize-y rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-3 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:border-[#24476A] focus:bg-[#FFFFFF] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15"
          />
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#1E293B]">
          <span>Status</span>
          <select
            {...register("status")}
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#1E293B] focus:border-[#24476A] focus:bg-[#FFFFFF] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15"
          >
            <option value="To do">To do</option>
            <option value="In progress">In progress</option>
            <option value="Done">Done</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#1E293B]">
          <span>Owner</span>
          <input
            {...register("owner")}
            aria-invalid={Boolean(errors.owner)}
            aria-describedby={errors.owner ? "task-owner-error" : undefined}
            placeholder="Enter task owner"
            className="min-h-12 w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-[13px] py-[11px] text-[#1E293B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24476A] aria-invalid:border-rose-500"
          />
          {errors.owner && (
            <span className="text-[13px] text-[#b42318]" id="task-owner-error" role="alert">
              {errors.owner.message}
            </span>
          )}
        </label>

        <label className="col-span-full flex min-w-0 flex-col gap-2 text-sm text-[#1E293B]">
          <span>Task image (optional, max 5 MB)</span>
          <input
            {...register("image")}
            type="file"
            accept="image/*"
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-3 text-sm text-[#1E293B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#EFF6FF] file:px-3 file:py-2 file:text-[#24476A]"
          />
          {task?.imageUrl && (
            <img
              src={task.imageUrl}
              alt={`${task.title} current image`}
              className="mt-2 max-h-56 w-fit rounded-xl object-cover"
            />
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
          {isSubmitting ? "Saving..." : task ? "Save changes" : "Save task"}
        </button>
      </div>
    </form>
  );
};

export default TaskForm;
