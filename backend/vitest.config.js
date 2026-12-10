import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const resolveBackendDep = (pkg) => path.join(__dirname, "node_modules", pkg);

export default defineConfig({
	resolve: {
		alias: {
			vitest: resolveBackendDep("vitest"),
			supertest: resolveBackendDep("supertest"),
			mongoose: resolveBackendDep("mongoose"),
			"mongodb-memory-server": resolveBackendDep("mongodb-memory-server"),
			"socket.io-client": resolveBackendDep("socket.io-client"),
		},
	},
	test: {
		environment: "node",
		include: ["../tests/**/*.test.js"],
		testTimeout: 30000,
		hookTimeout: 30000,
	},
});
