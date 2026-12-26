import assert from "node:assert/strict";
import test from "node:test";
import { isPublicPath, isStaff } from "../src/lib/auth/config";

test("only app_metadata can make someone staff", () => {
  assert.equal(isStaff({ app_metadata: { role: "staff" } }), true);
  assert.equal(isStaff({ app_metadata: { provider: "email" } }), false);
  assert.equal(isStaff({ app_metadata: {}, user_metadata: { role: "staff" } } as Parameters<typeof isStaff>[0]), false);
  assert.equal(isStaff(null), false);
});

test("back-office pages stay behind login", () => {
  for (const path of ["/", "/crm", "/aar", "/qr", "/demo", "/api/fb-demo/publish"]) assert.equal(isPublicPath(path), false, path);
  for (const path of ["/login", "/demo/some-venue", "/api/qr/abc", "/privacy"]) assert.equal(isPublicPath(path), true, path);
});
