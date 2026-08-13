import type { UserConfig } from "tsdown";

export function createLibConfig({
  platform = "neutral",
  exports = true,
}: Pick<UserConfig, "platform" | "exports">) {
  return {
    entry: [
      "src/**/*.{ts,tsx}",
      "!src/**/*.{test,test-d,try}.{ts,tsx}",
      "!src/try.ts",
    ],
    dts: {
      sourcemap: true,
    },
    unbundle: true,
    platform,
    exports,
  } satisfies UserConfig;
}

export function createCliConfig({
  entry = "src/index.ts",
}: {
  entry?: UserConfig["entry"];
} = {}) {
  return {
    entry,
    platform: "node",
    exports: false,
  } satisfies UserConfig;
}
