import http from "node:http";
import { NextRequest } from "next/server";
import { GET as healthGet } from "../../src/app/api/health/route";
import { GET as radarGet } from "../../src/app/api/radar/route";
import { GET as auditGet } from "../../src/app/api/audit/route";
import { POST as chatPost } from "../../src/app/api/chat/route";
import { POST as approvePost } from "../../src/app/api/approvals/[id]/approve/route";
import { POST as rejectPost } from "../../src/app/api/approvals/[id]/reject/route";
import { GET as reportGet } from "../../src/app/api/sessions/[id]/report/route";

export function createTestServer() {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = url.pathname;
      const method = req.method || "GET";

      // Read request body
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      const bodyBuffer = Buffer.concat(chunks);

      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v !== undefined) {
          if (Array.isArray(v)) {
            v.forEach(val => headers.append(k, val));
          } else {
            headers.set(k, v);
          }
        }
      }

      const nextReq = new NextRequest(url.toString(), {
        method,
        headers,
        body: method !== "GET" && method !== "HEAD" && bodyBuffer.length > 0 ? bodyBuffer : undefined,
      });

      let nextRes: Response | null = null;

      if (pathname === "/api/health") {
        nextRes = await healthGet();
      } else if (pathname === "/api/radar") {
        nextRes = await radarGet(nextReq);
      } else if (pathname === "/api/audit") {
        nextRes = await auditGet(nextReq);
      } else if (pathname === "/api/chat") {
        nextRes = await chatPost(nextReq);
      } else if (pathname.startsWith("/api/approvals/") && pathname.endsWith("/approve")) {
        const id = pathname.split("/")[3] || "";
        nextRes = await approvePost(nextReq, { params: Promise.resolve({ id }) });
      } else if (pathname.startsWith("/api/approvals/") && pathname.endsWith("/reject")) {
        const id = pathname.split("/")[3] || "";
        nextRes = await rejectPost(nextReq, { params: Promise.resolve({ id }) });
      } else if (pathname.startsWith("/api/sessions/") && pathname.endsWith("/report")) {
        const id = pathname.split("/")[3] || "";
        nextRes = await reportGet(nextReq, { params: Promise.resolve({ id }) });
      } else {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: "NOT_FOUND" }));
        return;
      }

      if (nextRes) {
        res.statusCode = nextRes.status;
        nextRes.headers.forEach((val, key) => {
          res.setHeader(key, val);
        });

        if (nextRes.body) {
          const reader = nextRes.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(value);
          }
          res.end();
        } else {
          const text = await nextRes.text();
          res.end(text);
        }
      }
    } catch (err: any) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: "INTERNAL", detail: err.message }));
    }
  });

  return server;
}
