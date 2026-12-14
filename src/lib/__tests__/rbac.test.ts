import { describe, expect, it } from "vitest";
import { assertOperatorAccess, canAccessItinerary } from "../rbac";

describe("tenant isolation", () => {
  it("allows access within the same operator", () => {
    const user = { operatorId: "op-1" };
    expect(canAccessItinerary(user, { operatorId: "op-1" })).toBe(true);
  });

  it("blocks cross-operator access", () => {
    const user = { operatorId: "op-1" };
    expect(canAccessItinerary(user, { operatorId: "op-2" })).toBe(false);
    expect(() => assertOperatorAccess(user, "op-2")).toThrow();
  });

  it("does not treat an empty operator id as access", () => {
    expect(canAccessItinerary({ operatorId: "" }, { operatorId: "" })).toBe(false);
  });
});
