import { useState } from "react";
import api from "../services/api.js";

const AiAssistant = () => {
  const [prompt, setPrompt] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const submittedPrompt = prompt.trim();

    if (!submittedPrompt) {
      setError("Enter a prompt to generate an analysis.");
      setAnalysis("");
      return;
    }

    setIsLoading(true);
    setError("");
    setAnalysis("");

    try {
      const { data } = await api.post("/ai/analyse", {
        prompt: submittedPrompt,
      });

      if (typeof data.analysis !== "string" || !data.analysis.trim()) {
        throw new Error("The AI service returned an empty analysis.");
      }

      setAnalysis(data.analysis);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ??
          (requestError.request
            ? "Unable to reach the AI service. Check that the backend is running."
            : requestError.message || "Unable to generate an analysis.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="page-enter mx-auto max-w-[1000px] px-4 py-8 text-[#1E293B] sm:px-6 lg:px-8">
      <header className="mb-7">
        <p className="mb-1 text-sm font-semibold text-[#24476A]">PulseWorks AI</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] sm:text-3xl">
          AI Assistant
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">
          Ask a question or describe what you would like the assistant to analyse.
        </p>
      </header>

      <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_8px_30px_rgba(0,0,0,.18)] sm:p-6">
        <form onSubmit={handleSubmit}>
          <label
            htmlFor="ai-prompt"
            className="mb-2 block text-sm font-semibold text-[#1E293B]"
          >
            Your prompt
          </label>
          <textarea
            id="ai-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="For example: Analyse our current tasks and suggest ways to improve productivity."
            rows={6}
            aria-describedby={error ? "ai-prompt-error" : undefined}
            className="min-h-36 w-full resize-y rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-4 text-sm leading-6 text-[#1E293B] placeholder:text-[#64748B] focus:border-[#24476A] focus:outline-none focus:ring-4 focus:ring-[#24476A]/15"
          />
          {error && (
            <p
              id="ai-prompt-error"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
              role="alert"
            >
              {error}
            </p>
          )}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#64748B]">
              Your workspace tasks may be used as relevant context.
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#24476A] hover:bg-[#1E3A5F] px-5 text-sm font-semibold text-[#FFFFFF] shadow-[0_8px_24px_rgba(36,71,106,.22)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(36,71,106,.34)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Generating..." : "Generate Analysis"}
            </button>
          </div>
        </form>
      </section>

      {isLoading && (
        <p className="mt-5 text-sm text-[#64748B]" role="status" aria-live="polite">
          Generating your analysis...
        </p>
      )}

      {analysis && (
        <section
          className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_8px_30px_rgba(0,0,0,.18)] sm:p-6"
          aria-labelledby="ai-analysis-title"
        >
          <h2
            id="ai-analysis-title"
            className="mb-3 text-lg font-bold text-[#1E293B]"
          >
            Analysis
          </h2>
          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[#1E293B]">
            {analysis}
          </p>
        </section>
      )}
    </main>
  );
};

export default AiAssistant;
