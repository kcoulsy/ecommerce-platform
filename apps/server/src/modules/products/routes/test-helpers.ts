import { expect } from "bun:test";
import { json, jsonRequest, type JsonBody } from "../../../test/http";

export async function createCategory(
  input: Record<string, unknown> = { name: "Shirts", slug: "shirts" },
) {
  const response = await jsonRequest("POST", "/v1/admin/categories", input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; slug: string } }>(response);
}

export async function createCollection(
  input: Record<string, unknown> = { name: "Summer", slug: "summer" },
) {
  const response = await jsonRequest("POST", "/v1/admin/collections", input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; slug: string } }>(response);
}

export async function createAttribute(
  input: Record<string, unknown> = { name: "Size", slug: "size" },
) {
  const response = await jsonRequest("POST", "/v1/admin/attributes", input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; slug: string } }>(response);
}

export async function createAttributeOption(
  attributeId: string,
  input: Record<string, unknown> = { name: "Small", slug: "small" },
) {
  const response = await jsonRequest("POST", `/v1/admin/attributes/${attributeId}/options`, input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; slug: string } }>(response);
}

export async function createProductType(input: JsonBody) {
  const response = await jsonRequest("POST", "/v1/admin/product-types", input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; slug: string } }>(response);
}

export async function createProduct(input: JsonBody) {
  const response = await jsonRequest("POST", "/v1/admin/products", input);
  expect(response.status).toBe(201);

  return json<{
    data: { id: string; slug: string; status: string; variants: { id: string; sku: string }[] };
  }>(response);
}

export async function createVariant(productId: string, input: JsonBody) {
  const response = await jsonRequest("POST", `/v1/admin/products/${productId}/variants`, input);
  expect(response.status).toBe(201);

  const body = await json<{ data: { variants: { id: string; sku: string }[] } }>(response);
  const sku = !Array.isArray(input) && typeof input.sku === "string" ? input.sku : null;

  if (sku) {
    body.data.variants.sort((a, b) => Number(b.sku === sku) - Number(a.sku === sku));
  }

  return body;
}
