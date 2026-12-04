import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  BridgeRequestSchema,
  BridgeResponseSchema,
  validateRequestShape,
} from "./external-db-bridge/contract.ts";

Deno.test("external-db-bridge contract validation", async (t) => {
  await t.step("should validate a valid request payload", () => {
    const validPayload = {
      action: "sync_order",
      table: "service_orders",
      params: { data: { test: true } },
    };
    assertEquals(BridgeRequestSchema.safeParse(validPayload).success, true);
  });

  await t.step("should fail on invalid action", () => {
    const invalidPayload = { action: "invalid_action", table: "service_orders", params: {} };
    assertEquals(BridgeRequestSchema.safeParse(invalidPayload).success, false);
  });

  await t.step("should fail on unsupported table", () => {
    const invalidPayload = { action: "sync_order", table: "users", params: {} };
    assertEquals(BridgeRequestSchema.safeParse(invalidPayload).success, false);
  });

  await t.step("should validate a successful response format", () => {
    const validResponse = {
      success: true,
      action: "fetch_inventory",
      table: "catalog_products",
      data: [],
      metadata: { execution_time_ms: 100 },
    };
    assertEquals(BridgeResponseSchema.safeParse(validResponse).success, true);
  });

  await t.step("rejects success response without action/table echoed back", () => {
    const missingEcho = { success: true, data: [], metadata: { execution_time_ms: 1 } };
    assertEquals(BridgeResponseSchema.safeParse(missingEcho).success, false);
  });

  await t.step("rejects success response with negative execution time", () => {
    const badTiming = {
      success: true,
      action: "sync_order",
      table: "service_orders",
      data: [],
      metadata: { execution_time_ms: -1 },
    };
    assertEquals(BridgeResponseSchema.safeParse(badTiming).success, false);
  });

  await t.step("rejects error response without code", () => {
    assertEquals(
      BridgeResponseSchema.safeParse({ success: false, error: { message: "x" } }).success,
      false,
    );
  });

  await t.step("should validate an error response format", () => {
    const errorResponse = {
      success: false,
      error: { code: "INVALID_PAYLOAD", message: "Error message" },
    };
    assertEquals(BridgeResponseSchema.safeParse(errorResponse).success, true);
  });

  await t.step("rejects action/table combination that is not allowed", () => {
    const payload = BridgeRequestSchema.parse({
      action: "fetch_inventory",
      table: "service_orders",
      params: {},
    });
    assertEquals(validateRequestShape(payload), "ACTION_NOT_ALLOWED");
  });

  await t.step("write action requires params.data", () => {
    const payload = BridgeRequestSchema.parse({
      action: "sync_order",
      table: "service_orders",
      params: { id: "3f2504e0-4f89-11d3-9a0c-0305e82c3301" },
    });
    assertEquals(validateRequestShape(payload), "INVALID_PAYLOAD");
  });

  await t.step("update_status requires params.id", () => {
    const payload = BridgeRequestSchema.parse({
      action: "update_status",
      table: "service_orders",
      params: { data: { status: "aprovada" } },
    });
    assertEquals(validateRequestShape(payload), "INVALID_PAYLOAD");
  });

  await t.step("valid write passes shape validation", () => {
    const payload = BridgeRequestSchema.parse({
      action: "sync_order",
      table: "service_orders",
      params: { id: "3f2504e0-4f89-11d3-9a0c-0305e82c3301", data: { status: "aberta" } },
    });
    assertEquals(validateRequestShape(payload), null);
  });
});
