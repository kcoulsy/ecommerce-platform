import { describe, expect, test } from "bun:test";
import { defaultSku, generateSku } from "./sku";

describe("sku helpers", () => {
  test("defaultSku uppercases slug segments", () => {
    expect(defaultSku("oak-chair")).toBe("OAK-CHAIR");
  });

  test("generateSku appends a suffix", () => {
    const sku = generateSku("oak-chair");
    expect(sku.startsWith("OAK-CHAIR-")).toBe(true);
    expect(sku.length).toBeGreaterThan("OAK-CHAIR".length);
  });
});
