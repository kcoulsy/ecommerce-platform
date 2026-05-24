import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";
import { createAttribute, createAttributeOption } from "./test-helpers";

beforeEach(resetTestDatabase);

describe("attribute routes", () => {
  test("creates, lists, and updates attributes and options", async () => {
    const attribute = await createAttribute();
    const option = await createAttributeOption(attribute.data.id);

    const attributes = await app.request("/v1/admin/attributes", { headers: adminHeaders });
    expect(attributes.status).toBe(200);
    expect(await json(attributes)).toMatchObject({
      data: [{ id: attribute.data.id, slug: "size", valueType: "text", unit: null }],
    });

    const options = await app.request(`/v1/admin/attributes/${attribute.data.id}/options`, {
      headers: adminHeaders,
    });
    expect(options.status).toBe(200);
    expect(await json(options)).toMatchObject({ data: [{ id: option.data.id, slug: "small" }] });

    const updateAttribute = await jsonRequest(
      "PATCH",
      `/v1/admin/attributes/${attribute.data.id}`,
      {
        name: "Fit",
        slug: "fit",
        valueType: "option",
      },
    );
    expect(updateAttribute.status).toBe(200);
    expect(await json(updateAttribute)).toMatchObject({
      data: { slug: "fit", valueType: "option", unit: null },
    });

    const updateOption = await jsonRequest(
      "PATCH",
      `/v1/admin/attribute-options/${option.data.id}`,
      {
        name: "Medium",
        slug: "medium",
        sortOrder: 2,
      },
    );
    expect(updateOption.status).toBe(200);
    expect(await json(updateOption)).toMatchObject({ data: { slug: "medium", sortOrder: 2 } });
  });

  test("validates attribute payloads and reports conflicts", async () => {
    const attribute = await createAttribute();
    await createAttributeOption(attribute.data.id, { name: "Small", slug: "small" });

    const invalidAttribute = await jsonRequest("POST", "/v1/admin/attributes", {
      name: "",
      slug: "",
    });
    expect(invalidAttribute.status).toBe(422);

    const duplicateAttribute = await jsonRequest("POST", "/v1/admin/attributes", {
      name: "Duplicate Size",
      slug: "size",
    });
    expect(duplicateAttribute.status).toBe(409);
    expect(await json(duplicateAttribute)).toMatchObject({
      error: { code: "ATTRIBUTE_SLUG_CONFLICT", message: "Attribute slug already exists" },
    });

    const invalidOption = await jsonRequest(
      "POST",
      `/v1/admin/attributes/${attribute.data.id}/options`,
      { name: "", slug: "medium", sortOrder: -1 },
    );
    expect(invalidOption.status).toBe(422);

    const duplicateOption = await jsonRequest(
      "POST",
      `/v1/admin/attributes/${attribute.data.id}/options`,
      { name: "Duplicate Small", slug: "small" },
    );
    expect(duplicateOption.status).toBe(409);
    expect(await json(duplicateOption)).toMatchObject({
      error: {
        code: "ATTRIBUTE_OPTION_SLUG_CONFLICT",
        message: "Attribute option slug already exists",
      },
    });
  });

  test("creates numeric attributes with units", async () => {
    const created = await jsonRequest("POST", "/v1/admin/attributes", {
      name: "Width",
      slug: "width",
      valueType: "number",
      unit: "cm",
    });

    expect(created.status).toBe(201);
    expect(await json(created)).toMatchObject({
      data: { slug: "width", valueType: "number", unit: "cm" },
    });
  });
});
