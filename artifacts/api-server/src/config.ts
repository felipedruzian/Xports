import "dotenv/config";

function readPort(...names: string[]): number {
  for (const name of names) {
    const raw = process.env[name];
    if (!raw) continue;
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
    throw new Error(`Invalid ${name} value: "${raw}"`);
  }
  return 3000;
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  appHost: process.env.APP_HOST?.trim() || "0.0.0.0",
  appPort: readPort("APP_PORT", "PORT"),
  ftDataDir: process.env.FT_DATA_DIR?.trim() || "/data/ft-bookmarks",
  ftOwnerHandle: process.env.FT_OWNER_HANDLE?.trim() || "fieldtheory",
  ftOwnerDisplayName: process.env.FT_OWNER_DISPLAY_NAME?.trim() || "fieldtheory",
  sessionSecret: process.env.SESSION_SECRET?.trim() || "xport-dev-secret-change-in-production",
};
