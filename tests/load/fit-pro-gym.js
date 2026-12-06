import http from "k6/http";
import { check, sleep } from "k6";

const configuredBaseUrl = __ENV.BASE_URL || "http://127.0.0.1:4173";
const localUrlPattern = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/?$/i;

// This test is deliberately restricted to loopback so it cannot hit production.
if (!localUrlPattern.test(configuredBaseUrl)) {
  throw new Error(
    "BASE_URL must be a local loopback URL such as http://127.0.0.1:4173. Production and remote hosts are blocked.",
  );
}

const BASE_URL = configuredBaseUrl.replace(/\/$/, "");
const MEMBER_CODE = "LOADTEST1";

const stages = [
  { duration: "1m", target: 20 },
  { duration: "2m", target: 20 },
  { duration: "1m", target: 50 },
  { duration: "2m", target: 50 },
  { duration: "1m", target: 100 },
  { duration: "3m", target: 100 },
  { duration: "1m", target: 0 },
];

export const options = {
  scenarios: {
    gym_users: {
      executor: "ramping-vus",
      startVUs: 0,
      stages,
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    http_req_duration: ["p(95)<500"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
    "http_req_duration{route:home}": ["p(95)<500"],
    "http_req_duration{route:member_login}": ["p(95)<500"],
    "http_req_duration{route:member_pass_route}": ["p(95)<500"],
    "http_req_duration{route:admin_dashboard}": ["p(95)<500"],
    "http_req_duration{route:admin_active_filter}": ["p(95)<500"],
  },
  discardResponseBodies: true,
};

function getPage(path, route) {
  const response = http.get(`${BASE_URL}${path}`, {
    tags: { route, name: `GET ${path}` },
  });

  check(response, {
    [`${route} responds with HTTP 200`]: (res) => res.status === 200,
    [`${route} returns HTML`]: (res) => (res.headers["Content-Type"] || "").includes("text/html"),
  });
}

export default function () {
  // Four out of five virtual users follow the public-to-member route flow.
  // Member authentication and member data are localStorage-only in this app,
  // so k6 can measure these SSR pages but cannot submit the browser-only login.
  getPage("/", "home");
  sleep(1);

  if (__VU % 5 === 0) {
    // One in five virtual users follows the owner dashboard route flow.
    getPage("/admin", "admin_dashboard");
    sleep(1);
    getPage("/admin?f=active", "admin_active_filter");
  } else {
    getPage("/login", "member_login");
    sleep(1);
    getPage(`/member/${MEMBER_CODE}`, "member_pass_route");
  }

  sleep(1);
}
