import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scriptPath = fileURLToPath(new URL("./fit-pro-gym.js", import.meta.url));
const script = await readFile(scriptPath, "utf8");
const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:8081";

assert.match(
  baseUrl,
  /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/?$/i,
  "endpoint smoke tests may only target loopback",
);

test("load script limits targets to localhost", () => {
  assert.match(script, /localUrlPattern/);
  assert.match(script, /Production and remote hosts are blocked/);
});

test("load script keeps the requested stages and thresholds", () => {
  assert.match(script, /target: 20/);
  assert.match(script, /target: 50/);
  assert.match(script, /target: 100/);
  assert.match(script, /p\(95\)<500/);
  assert.match(script, /rate<0\.01/);
  for (const route of [
    "home",
    "member_login",
    "member_pass_route",
    "admin_dashboard",
    "admin_active_filter",
  ]) {
    assert.match(script, new RegExp(`http_req_duration\\{route:${route}\\}`));
  }
});

for (const [path, name] of [
  ["/", "public home"],
  ["/login", "member login"],
  ["/admin", "owner dashboard"],
  ["/member/LOADTEST1", "member route"],
]) {
  test(`${name} returns a local HTML page`, async () => {
    const response = await fetch(new URL(path, baseUrl));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /text\/html/i);
    await response.body?.cancel();
  });
}
