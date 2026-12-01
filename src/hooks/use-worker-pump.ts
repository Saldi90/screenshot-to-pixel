import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { runWorkerNow } from "@/lib/gds.functions";
import { runnableCountQuery, settingsQuery } from "@/lib/gds/queries";

/**
 * While the Owner has the app open, nudge the worker when there is queued work so progress shows quickly.
 * The scheduled server tick keeps working when the browser is closed; this only speeds things up.
 * It re-runs immediately only when the previous tick made progress, so it never spins on stuck work.
 */
export function useWorkerPump() {
  const run = useServerFn(runWorkerNow);
  const qc = useQueryClient();
  const { data: count, dataUpdatedAt } = useQuery(runnableCountQuery());
  const { data: settings } = useQuery(settingsQuery());
  const busy = useRef(false);
  const [nonce, setNonce] = useState(0);
  const paused = !settings || settings.emergency_stop || !!settings.worker_paused_reason;

  useEffect(() => {
    if (paused || !count || busy.current) return;
    if (document.visibilityState !== "visible") return;
    busy.current = true;
    run()
      .then((r) => {
        if (r.steps > 0) setNonce((n) => n + 1);
      })
      .catch(() => undefined)
      .finally(() => {
        busy.current = false;
        void qc.invalidateQueries();
      });
  }, [count, dataUpdatedAt, nonce, paused, run, qc]);
}
