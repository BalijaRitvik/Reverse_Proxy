"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createServer = createServer;
const config_schema_1 = require("./config-schema");
const node_cluster_1 = __importDefault(require("node:cluster"));
const node_http_1 = __importDefault(require("node:http"));
const node_https_1 = __importDefault(require("node:https"));
const node_url_1 = require("node:url");
async function createServer(config) {
    const { workerCount, port } = config;
    const WORKER_POOL = [];
    /* ================= MASTER ================= */
    if (node_cluster_1.default.isPrimary) {
        console.log("master process is up");
        for (let i = 0; i < workerCount; i++) {
            const w = node_cluster_1.default.fork({
                CONFIG: JSON.stringify(config.config),
            });
            WORKER_POOL.push(w);
            console.log(`worker spawned ${i}`);
        }
        const server = node_http_1.default.createServer((req, res) => {
            // 🔧 CHANGE 1: ignore browser favicon request (prevents Bad Gateway)
            if (req.url === "/favicon.ico") {
                res.writeHead(204);
                res.end();
                return;
            }
            const index = Math.floor(Math.random() * WORKER_POOL.length);
            const worker = WORKER_POOL[index];
            if (!worker) {
                res.writeHead(500, { "Content-Type": "text/plain" });
                res.end("No worker available");
                return;
            }
            worker.send({
                url: req.url,
                method: req.method,
                headers: req.headers,
            });
            // 🔧 CHANGE 2: use `once` to avoid listener leaks
            worker.once("message", (reply) => {
                if (reply.errorCode) {
                    res.writeHead(Number(reply.errorCode), {
                        "Content-Type": "text/plain", // 🔧 CHANGE 3: stop browser download popup
                    });
                    res.end(reply.error);
                }
                else {
                    res.writeHead(200, {
                        "Content-Type": "application/json; charset=utf-8",
                    });
                    res.end(reply.data);
                }
            });
        });
        server.listen(port, () => {
            console.log(`Reverse proxy server listening on port ${port}`);
        });
        return;
    }
    /* ================= WORKER ================= */
    console.log("worker Node");
    const parsedConfig = await config_schema_1.rootConfigSchema.parseAsync(JSON.parse(process.env.CONFIG));
    process.on("message", (message) => {
        const requestURL = message.url || "/";
        const rule = parsedConfig.server.rules.find((r) => requestURL.startsWith(r.path));
        if (!rule) {
            process.send?.({
                errorCode: "404",
                error: "No matching rule found",
            });
            return;
        }
        const upstreamId = rule.upstreams[0];
        const upstream = parsedConfig.server.upstreams.find((u) => u.id === upstreamId);
        if (!upstream) {
            process.send?.({
                errorCode: "502",
                error: "Upstream not found",
            });
            return;
        }
        const target = new node_url_1.URL(upstream.url);
        const client = target.protocol === "https:" ? node_https_1.default : node_http_1.default;
        const proxyReq = client.request({
            hostname: target.hostname,
            port: target.port || (target.protocol === "https:" ? 443 : 80),
            path: requestURL, // ✅ FIX: preserve original path
            method: message.method || "GET",
            headers: {
                ...message.headers,
                host: target.hostname,
                "accept-encoding": "identity",
            },
        }, (proxyRes) => {
            let body = "";
            proxyRes.on("data", (chunk) => (body += chunk));
            proxyRes.on("end", () => {
                process.send?.({ data: body });
            });
        });
        // 🔧 CHANGE 8: prevent worker crash on upstream failure
        proxyReq.on("error", () => {
            process.send?.({
                errorCode: "502",
                error: "Bad Gateway",
            });
        });
        proxyReq.end();
    });
}
//# sourceMappingURL=server.js.map