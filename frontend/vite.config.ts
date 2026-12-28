import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { analyzeBrief } from "./src/lib/fallback-analyzer";

const MAX_BRIEF_CHARS = 20_000;

/** Serves POST /api/analyze with the rule-based analyzer when no backend target is configured. */
function devFallbackApi(): Plugin {
  return {
    name: "pinpoint-dev-fallback-api",
    configureServer(server) {
      server.middlewares.use("/api/analyze", (req, res) => {
        const send = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        };
        if (req.method !== "POST") return send(405, { detail: "Method not allowed" });

        let raw = "";
        let tooLarge = false;
        req.on("data", (chunk: Buffer) => {
          raw += chunk.toString("utf8");
          if (raw.length > MAX_BRIEF_CHARS * 2) {
            tooLarge = true;
            req.destroy();
          }
        });
        req.on("end", () => {
          if (tooLarge) return send(413, { detail: "Brief is too large" });
          try {
            const { brief } = JSON.parse(raw || "{}") as { brief?: unknown };
            if (typeof brief !== "string" || !brief.trim()) return send(422, { detail: "brief must be a non-empty string" });
            if (brief.length > MAX_BRIEF_CHARS) return send(413, { detail: `Brief exceeds ${MAX_BRIEF_CHARS} characters` });
            send(200, analyzeBrief(brief, "No LLM backend configured — set PINPOINT_API_TARGET to proxy the FastAPI service."));
          } catch {
            send(400, { detail: "Invalid JSON body" });
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.PINPOINT_API_TARGET;
  return {
    plugins: [react(), tailwindcss(), ...(target ? [] : [devFallbackApi()])],
    server: {
      host: true,
      port: 3000,
      strictPort: true,
      allowedHosts: [".vercel.run", ".vusercontent.net", "localhost"],
      proxy: target ? { "/api": { target, changeOrigin: true } } : undefined,
    },
  };
});
