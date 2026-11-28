import { createFileRoute } from "@tanstack/react-router";
import { publicClient } from "@/lib/public.server";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        const started = Date.now();
        let db = "ok";
        try {
          const { error } = await publicClient().from("shops").select("id", { head: true, count: "exact" }).limit(1);
          if (error) db = "error";
        } catch {
          db = "error";
        }
        const ok = db === "ok";
        return Response.json(
          { status: ok ? "ok" : "degraded", service: "winschoon", database: db, latency_ms: Date.now() - started, time: new Date().toISOString() },
          { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
