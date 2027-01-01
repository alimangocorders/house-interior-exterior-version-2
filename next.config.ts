import type { NextConfig } from "next";

const config: NextConfig = { output: "export", agentRules: false, experimental: { agentUpgrade: false }, images: { unoptimized: true }, turbopack: { root: __dirname } };
export default config;
