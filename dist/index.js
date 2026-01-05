"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const config_1 = require("./config");
const node_os_1 = __importDefault(require("node:os"));
const server_1 = require("./server");
async function main() {
    commander_1.program.option("--config <path>");
    commander_1.program.parse();
    const options = commander_1.program.opts();
    if (options && 'config' in options) {
        const validatedConfig = await (0, config_1.validateConfig)(await (0, config_1.parseYAMLConfig)(options.config));
        await (0, server_1.createServer)({ port: validatedConfig.server.listen,
            workerCount: validatedConfig.server.workers ?? node_os_1.default.cpus().length,
            config: validatedConfig });
    }
}
;
main();
//# sourceMappingURL=index.js.map