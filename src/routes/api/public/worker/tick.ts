import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Scheduled worker tick. Called by the managed cron schedule; verifies the cron credential first.
export const Route = createFileRoute("/api/public/worker/tick")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { runTick } = await import("@/lib/gds/worker.server");
        const job = runTick({ source: "cron", maxSteps: 2, timeBudgetMs: 25_000 });
        // The scheduler hangs up after a few seconds; keep working after the response when the runtime allows it.
        const waitUntil = (request as Request & { waitUntil?: (p: Promise<unknown>) => void }).waitUntil;
        if (typeof waitUntil === "function") {
          waitUntil.call(request, job.catch((e: unknown) => console.error("[worker] cron tick failed", e)));
          return Response.json({ accepted: true }, { status: 202 });
        }
        const result = await job;
        return Response.json({ status: result.status, steps: result.steps });
      },
    },
  },
});
