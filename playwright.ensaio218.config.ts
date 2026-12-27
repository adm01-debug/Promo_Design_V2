import base from "./playwright.config";
export default {
  ...base,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  webServer: { ...base.webServer, timeout: 600_000 },
};
