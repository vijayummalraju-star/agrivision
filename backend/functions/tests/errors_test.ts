import { assertEquals } from "jsr:@std/assert@1";
import { describeError } from "../_shared/errors.ts";

Deno.test("describeError keeps only the error name and message", () => {
  const err = new Error("storage remove failed: not found");
  err.cause = { path: "user-id/scan.jpg", token: "should-not-be-logged" };
  assertEquals(describeError(err), "Error: storage remove failed: not found");
});

Deno.test("describeError reads only the message of plain error objects", () => {
  const postgrestError = {
    message: "new row violates check constraint",
    details: "Failing row contains (private notes)",
  };
  assertEquals(describeError(postgrestError), "new row violates check constraint");
});

Deno.test("describeError caps long messages and ignores other values", () => {
  assertEquals(describeError(new Error("x".repeat(1000))).length, 300);
  assertEquals(describeError("raw request body"), "unknown error");
  assertEquals(describeError(null), "unknown error");
});
