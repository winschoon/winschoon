import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { importProductArguments, importProductSchema } from "@/lib/import-product";

const resultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), product_id: z.string().uuid(), url: z.string() }),
  z.object({ ok: z.literal(false), error: z.string(), status: z.number().int() }),
]);
const failure = (error: string, status: number) => Response.json({ ok: false, error }, { status });

export const Route = createFileRoute("/api/public/import-product")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("x-import-token");
        if (!token || token.length > 4096) return failure("Unauthorized", 401);
        try {
          const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
          const tokenHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const auth = await supabaseAdmin.from("import_tokens").select("id").eq("token_hash", tokenHash).eq("active", true).maybeSingle();
          if (auth.error) return failure("Import service unavailable", 503);
          if (!auth.data) return failure("Unauthorized", 401);
          if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return failure("Expected JSON", 415);
          const reader = request.body?.getReader();
          if (!reader) return failure("Invalid JSON", 400);
          const chunks: Uint8Array[] = [];
          let length = 0;
          while (true) {
            const chunk = await reader.read();
            if (chunk.done) break;
            length += chunk.value.byteLength;
            if (length > 100_000) { await reader.cancel(); return failure("Request too large", 413); }
            chunks.push(chunk.value);
          }
          const bytes = new Uint8Array(length);
          let offset = 0;
          for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
          let body: unknown;
          try { body = JSON.parse(new TextDecoder().decode(bytes)); }
          catch { return failure("Invalid JSON", 400); }
          const product = importProductSchema.safeParse(body);
          if (!product.success) return failure("Invalid product: " + product.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "), 400);
          // The transaction rechecks the token, serializes shop imports, and applies existing guards.
          const saved = await supabaseAdmin.rpc("import_ready_product", importProductArguments(tokenHash, product.data));
          if (saved.error) return failure("Product import failed; existing product guards remain enforced", 409);
          const result = resultSchema.safeParse(saved.data);
          if (!result.success) return failure("Import service unavailable", 503);
          if (!result.data.ok) return failure(result.data.error, result.data.status);
          return Response.json(result.data);
        } catch {
          return failure("Import service unavailable", 503);
        }
      },
    },
  },
});