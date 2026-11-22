import test from "node:test";
import assert from "node:assert/strict";
import { studentPasswordError, validateStudentPassword } from "./studentPassword.js";

test("student password validation enforces all requirements", () => {
  const valid = { current: "OldPass1", next: "NewPass1", confirm: "NewPass1" };
  assert.equal(validateStudentPassword(valid), "");
  assert.match(validateStudentPassword({ ...valid, current: "" }), /complete/);
  assert.match(validateStudentPassword({ ...valid, current: valid.next }), /different/);
  for (const password of ["Short1a", "lowercase1", "UPPERCASE1", "NoNumbers"]) {
    assert.match(validateStudentPassword({ ...valid, next: password, confirm: password }), /security standards/);
  }
  assert.match(validateStudentPassword({ ...valid, confirm: "OtherPass1" }), /do not match/);
});

test("student password errors explain incorrect credentials and expired sessions", () => {
  assert.match(studentPasswordError({ code: "auth/invalid-credential" }), /current password.*incorrect/);
  assert.match(studentPasswordError({ code: "auth/requires-recent-login" }), /sign in again/);
  assert.match(studentPasswordError({ code: "auth/network-request-failed" }), /internet/);
});
