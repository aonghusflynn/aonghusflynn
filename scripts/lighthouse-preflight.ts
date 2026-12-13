/**
 * Runs before `lhci autorun` (npm run test:lighthouse). lhci audits whatever
 * answers on the port in lighthouserc.json and only warns if its own server
 * never starts, so a stale preview or another worktree's server on that port
 * would be audited instead of this build. Fail fast if the port is taken.
 */
import { connect } from "node:net";

const PORT = 4322;
const HOSTS = ["127.0.0.1", "::1"];

const inUse = (host: string) =>
  new Promise<boolean>((resolve) => {
    const s = connect({ host, port: PORT });
    s.setTimeout(1000);
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("timeout", () => (s.destroy(), resolve(false)));
    s.once("error", () => resolve(false));
  });

const taken = (await Promise.all(HOSTS.map(inUse))).some(Boolean);
if (taken) {
  console.error(
    `test:lighthouse: port ${PORT} is already in use, so Lighthouse could audit the wrong server.\n` +
      `Stop whatever is listening (lsof -iTCP:${PORT} -sTCP:LISTEN) and rerun.`,
  );
  process.exit(1);
}
