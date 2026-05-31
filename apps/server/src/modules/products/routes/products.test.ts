import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";
import {
  createAttribute,
  createAttributeOption,
  createCategory,
  createCollection,
  createProduct,
  createProductType,
} from "./test-helpers";

beforeEach(resetTestDatabase);

describe("product routes", () => {
  test("validates product request bodies and query params before creating data", async () => {
    const response = await jsonRequest("POST", "/v1/admin/products", {
      name: "",
      slug: "invalid-product",
      media: [{ url: "not-a-url" }],
    });

    expect(response.status).toBe(422);
    const body = await json<{ error: { code: string; details: { issues: unknown[] } } }>(response);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.issues).toBeArray();
    expect(body.error.details.issues.length).toBeGreaterThanOrEqual(2);

    const invalidQuery = await app.request("/v1/products?limit=0");
    expect(invalidQuery.status).toBe(422);

    const list = await app.request("/v1/admin/products", { headers: adminHeaders });
    const listBody = await json<{ data: unknown[] }>(list);
    expect(listBody.data).toHaveLength(0);
  });

  test("creates products with assignments and exposes active products to the storefront", async () => {
    const category = await createCategory();
    const collection = await createCollection();
    const attribute = await createAttribute();

    const created = await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      description: "Soft cotton tee",
      status: "active",
      media: [{ url: "https://cdn.example.com/tee.jpg", alt: "Tee", sortOrder: 0 }],
      attributes: [{ attributeId: attribute.data.id }],
      categoryIds: [category.data.id],
      collectionIds: [collection.data.id],
    });

    await createProduct({
      name: "Hidden Tee",
      slug: "hidden-tee",
      status: "draft",
    });

    const detail = await app.request("/v1/products/classic-tee");
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({
      data: {
        id: created.data.id,
        slug: "classic-tee",
        status: "active",
        media: [{ url: "https://cdn.example.com/tee.jpg", alt: "Tee" }],
        attributes: [{ id: attribute.data.id, slug: "size" }],
        categories: [{ id: category.data.id, slug: "shirts" }],
        collections: [{ id: collection.data.id, slug: "summer" }],
      },
    });

    const list = await app.request("/v1/products?limit=10");
    expect(list.status).toBe(200);
    const listBody = await json<{ data: { slug: string }[]; pageInfo: { hasNextPage: boolean } }>(
      list,
    );
    expect(listBody.data.map((product) => product.slug)).toEqual(["classic-tee"]);
    expect(listBody.pageInfo.hasNextPage).toBe(false);
  });

  test("creates simple products with a default sellable variant", async () => {
    const created = await createProduct({
      name: "Consultation",
      slug: "consultation",
      kind: "service",
      requiresShipping: false,
      trackInventory: false,
      status: "active",
      variants: [
        {
          sku: "CONSULT-30",
          price: 7500,
          currency: "USD",
          attributes: [],
          inventory: { quantityOnHand: 0, quantityReserved: 0, lowStockThreshold: 0 },
        },
      ],
    });

    const storefront = await app.request("/v1/products/consultation");
    expect(storefront.status).toBe(200);
    expect(await json(storefront)).toMatchObject({
      data: {
        id: created.data.id,
        kind: "service",
        requiresShipping: false,
        trackInventory: false,
        variants: [
          {
            sku: "CONSULT-30",
            isDefault: true,
            price: 7500,
            attributes: [],
          },
        ],
      },
    });

    const inStock = await createProduct({
      name: "Notebook",
      slug: "notebook",
      status: "active",
      variants: [
        {
          sku: "NOTEBOOK",
          price: 1200,
          attributes: [],
          inventory: { quantityOnHand: 5, quantityReserved: 1, lowStockThreshold: 1 },
        },
      ],
    });

    const filtered = await app.request("/v1/admin/products?q=note&kind=physical&stock=in_stock", {
      headers: adminHeaders,
    });
    expect(filtered.status).toBe(200);
    expect(await json(filtered)).toMatchObject({
      data: [{ id: inStock.data.id, slug: "notebook" }],
    });
  });

  test("creates and updates typed product attribute values", async () => {
    const width = await createAttribute({ name: "Width", slug: "width", valueType: "number", unit: "cm" });
    const material = await createAttribute({ name: "Material", slug: "material", valueType: "text" });

    const created = await createProduct({
      name: "Sized Shelf",
      slug: "sized-shelf",
      status: "active",
      attributes: [
        { attributeId: width.data.id, numberValue: 45.5 },
        { attributeId: material.data.id, textValue: "Oak" },
      ],
    });

    const detail = await app.request(`/v1/admin/products/${created.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({
      data: {
        attributes: [
          { id: material.data.id, valueType: "text" },
          { id: width.data.id, valueType: "number", unit: "cm" },
        ],
        attributeValues: [
          {
            attribute: { id: material.data.id, slug: "material" },
            value: { textValue: "Oak" },
          },
          {
            attribute: { id: width.data.id, slug: "width", unit: "cm" },
            value: { numberValue: 45.5 },
          },
        ],
      },
    });

    const update = await jsonRequest("PATCH", `/v1/admin/products/${created.data.id}`, {
      attributes: [{ attributeId: width.data.id, numberValue: 50 }],
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: {
        attributes: [{ id: width.data.id }],
        attributeValues: [{ attribute: { id: width.data.id }, value: { numberValue: 50 } }],
      },
    });
  });

  test("validates typed product attribute values", async () => {
    const width = await createAttribute({ name: "Width", slug: "width", valueType: "number", unit: "cm" });

    const wrongType = await jsonRequest("POST", "/v1/admin/products", {
      name: "Bad Shelf",
      slug: "bad-shelf",
      attributes: [{ attributeId: width.data.id, textValue: "wide" }],
    });
    expect(wrongType.status).toBe(422);

    const duplicate = await jsonRequest("POST", "/v1/admin/products", {
      name: "Duplicate Shelf",
      slug: "duplicate-shelf",
      attributes: [
        { attributeId: width.data.id, numberValue: 10 },
        { attributeId: width.data.id, numberValue: 11 },
      ],
    });
    expect(duplicate.status).toBe(422);
  });

  test("supports product types, required attributes, and multi-value attributes", async () => {
    const material = await createAttribute({
      name: "Material",
      slug: "material",
      valueType: "text",
      multiValue: true,
      searchable: true,
      filterable: true,
    });
    const care = await createAttribute({ name: "Care", slug: "care", valueType: "option", required: true });
    const washable = await createAttributeOption(care.data.id, { name: "Machine Wash", slug: "machine-wash" });
    const productType = await createProductType({
      name: "Apparel",
      slug: "apparel",
      kind: "physical",
      attributes: [
        { attributeId: material.data.id, sortOrder: 0 },
        { attributeId: care.data.id, required: true, sortOrder: 1 },
      ],
    });
    const productTypes = await app.request("/v1/admin/product-types", { headers: adminHeaders });
    expect(productTypes.status).toBe(200);
    expect(await json(productTypes)).toMatchObject({
      data: [{ id: productType.data.id, slug: "apparel", attributes: expect.any(Array) }],
    });

    const missingRequired = await jsonRequest("POST", "/v1/admin/products", {
      name: "Bad Hoodie",
      slug: "bad-hoodie",
      productTypeId: productType.data.id,
      attributes: [{ attributeId: material.data.id, textValue: "Cotton" }],
    });
    expect(missingRequired.status).toBe(422);

    const created = await createProduct({
      name: "Layered Hoodie",
      slug: "layered-hoodie",
      productTypeId: productType.data.id,
      attributes: [
        { attributeId: material.data.id, textValue: "Cotton", sortOrder: 0 },
        { attributeId: material.data.id, textValue: "Fleece", sortOrder: 1 },
        { attributeId: care.data.id, optionId: washable.data.id },
      ],
    });

    const detail = await app.request(`/v1/admin/products/${created.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    const detailBody = await json<{
      data: {
        productType: { id: string; attributes: Array<{ attribute: { id: string; multiValue?: boolean }; required?: boolean }> };
        attributeValues: Array<{ attribute: { id: string }; value: { textValue?: string; option?: { id: string } | null } }>;
      };
    }>(detail);
    expect(detailBody).toMatchObject({
      data: {
        productType: {
          id: productType.data.id,
          attributes: [
            { attribute: { id: material.data.id, multiValue: true } },
            { attribute: { id: care.data.id }, required: true },
          ],
        },
      },
    });
    expect(detailBody.data.attributeValues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          attribute: expect.objectContaining({ id: material.data.id }),
          value: expect.objectContaining({ textValue: "Cotton" }),
        }),
        expect.objectContaining({
          attribute: expect.objectContaining({ id: material.data.id }),
          value: expect.objectContaining({ textValue: "Fleece" }),
        }),
        expect.objectContaining({
          attribute: expect.objectContaining({ id: care.data.id }),
          value: expect.objectContaining({ option: expect.objectContaining({ id: washable.data.id }) }),
        }),
      ]),
    );
  });

  test("rejects the legacy attributeIds write path", async () => {
    const attribute = await createAttribute();

    const response = await jsonRequest("POST", "/v1/admin/products", {
      name: "Legacy Tee",
      slug: "legacy-tee",
      attributeIds: [attribute.data.id],
    });

    expect(response.status).toBe(422);
  });

  test("updates and archives products through admin routes", async () => {
    const created = await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      status: "active",
    });

    const update = await jsonRequest("PATCH", `/v1/admin/products/${created.data.id}`, {
      name: "Updated Tee",
      slug: "updated-tee",
      media: [{ url: "https://cdn.example.com/updated.jpg" }],
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: {
        id: created.data.id,
        name: "Updated Tee",
        slug: "updated-tee",
        media: [{ url: "https://cdn.example.com/updated.jpg" }],
      },
    });

    const archive = await app.request(`/v1/admin/products/${created.data.id}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    expect(archive.status).toBe(200);
    expect(await json(archive)).toMatchObject({
      data: { id: created.data.id, status: "archived" },
    });

    const storefront = await app.request("/v1/products/updated-tee");
    expect(storefront.status).toBe(404);
  });

  test("returns useful errors for conflicts and missing products", async () => {
    await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      status: "active",
    });

    const duplicate = await jsonRequest("POST", "/v1/admin/products", {
      name: "Duplicate Tee",
      slug: "classic-tee",
      status: "active",
    });
    expect(duplicate.status).toBe(409);
    expect(await json(duplicate)).toMatchObject({
      error: { code: "PRODUCT_SLUG_CONFLICT", message: "Product slug already exists" },
    });

    const missing = await app.request("/v1/admin/products/prod_missing", { headers: adminHeaders });
    expect(missing.status).toBe(404);
    expect(await json(missing)).toMatchObject({
      error: { code: "PRODUCT_NOT_FOUND", message: "Product not found" },
    });
  });

  test("suggests unique SKUs and uploads product images", async () => {
    const created = await createProduct({
      name: "SKU Tee",
      slug: "sku-tee",
      status: "active",
      variants: [{ sku: "SKU-TEE-AAAA", price: 1000, currency: "USD" }],
    });

    const suggest = await app.request("/v1/admin/products/suggest-sku?slug=sku-tee", {
      headers: adminHeaders,
    });
    expect(suggest.status).toBe(200);
    const suggestBody = await json<{ data: { sku: string } }>(suggest);
    expect(suggestBody.data.sku).toMatch(/^SKU-TEE-[A-Z0-9-]+$/);
    expect(suggestBody.data.sku).not.toBe("SKU-TEE-AAAA");

    const variantId = created.data.variants[0]?.id;
    expect(variantId).toBeDefined();

    const exceptVariant = await app.request(
      `/v1/admin/products/suggest-sku?slug=sku-tee&exceptVariantId=${variantId}`,
      { headers: adminHeaders },
    );
    expect(exceptVariant.status).toBe(200);
    const exceptBody = await json<{ data: { sku: string } }>(exceptVariant);
    expect(exceptBody.data.sku).toMatch(/^SKU-TEE-[A-Z0-9-]+$/);

    const formData = new FormData();
    formData.set("file", new File([new Uint8Array([137, 80, 78, 71])], "product.png", { type: "image/png" }));
    const upload = await app.request("/v1/admin/products/media/upload", {
      method: "POST",
      headers: { "x-test-user-id": "admin-user" },
      body: formData,
    });
    expect(upload.status).toBe(201);
    const uploadBody = await json<{ data: { url: string; storageKey: string } }>(upload);
    expect(uploadBody.data.url).toMatch(/^https?:\/\//);
    expect(uploadBody.data.storageKey).toContain("products/uploads");

    const digitalFormData = new FormData();
    digitalFormData.set(
      "file",
      new File([new Uint8Array([37, 80, 68, 70])], "guide.pdf", { type: "application/pdf" }),
    );
    const digitalUpload = await app.request("/v1/admin/products/digital/upload", {
      method: "POST",
      headers: { "x-test-user-id": "admin-user" },
      body: digitalFormData,
    });
    expect(digitalUpload.status).toBe(201);
    const digitalUploadBody = await json<{ data: { url: string; storageKey: string; fileName: string } }>(
      digitalUpload,
    );
    expect(digitalUploadBody.data.fileName).toBe("guide.pdf");
  });

  test("creates catalog extension products and redacts digital asset URLs on storefront reads", async () => {
    const component = await createProduct({
      name: "Component Tee",
      slug: "component-tee",
      status: "active",
      variants: [
        {
          sku: "COMP-TEE",
          price: 1500,
          currency: "USD",
          inventory: {
            quantityOnHand: 10,
            quantityReserved: 0,
            inventoryPolicy: "deny_when_out_of_stock",
            lowStockThreshold: 0,
          },
        },
      ],
    });
    const componentVariantId = component.data.variants[0]!.id;

    const bundle = await createProduct({
      name: "Starter Bundle",
      slug: "starter-bundle",
      kind: "bundle",
      status: "active",
      variants: [
        {
          sku: "BUNDLE-STARTER",
          price: 4000,
          currency: "USD",
          bundleComponents: [{ componentVariantId, quantity: 2 }],
          inventory: {
            quantityOnHand: 0,
            quantityReserved: 0,
            inventoryPolicy: "deny_when_out_of_stock",
            lowStockThreshold: 0,
          },
        },
      ],
    });

    expect(bundle.data.variants[0]?.bundleComponents).toHaveLength(1);

    const digital = await createProduct({
      name: "Digital Guide",
      slug: "digital-guide",
      kind: "digital",
      status: "active",
      requiresShipping: false,
      trackInventory: false,
      digitalAssets: [
        {
          name: "Guide PDF",
          url: "https://cdn.example.com/guide.pdf",
          deliveryType: "download",
          maxDownloads: 3,
        },
      ],
      variants: [
        {
          sku: "GUIDE-DIGITAL",
          price: 999,
          currency: "USD",
          prices: [
            {
              currency: "USD",
              minQuantity: 2,
              price: 799,
              priority: 1,
            },
          ],
          inventory: {
            quantityOnHand: 0,
            quantityReserved: 0,
            inventoryPolicy: "allow_backorder",
            lowStockThreshold: 0,
          },
        },
      ],
    });

    expect(digital.data.digitalAssets).toHaveLength(1);
    expect(digital.data.variants[0]?.prices).toHaveLength(1);

    const adminDetail = await app.request(`/v1/admin/products/${digital.data.id}`, {
      headers: adminHeaders,
    });
    expect(adminDetail.status).toBe(200);
    const adminBody = await json<{ data: { digitalAssets: { url: string }[] } }>(adminDetail);
    expect(adminBody.data.digitalAssets[0]?.url).toBe("https://cdn.example.com/guide.pdf");

    const storefrontDetail = await app.request("/v1/products/digital-guide");
    expect(storefrontDetail.status).toBe(200);
    const storefrontBody = await json<{ data: { digitalAssets: Array<{ id: string; name: string; url?: string }> } }>(
      storefrontDetail,
    );
    expect(storefrontBody.data.digitalAssets[0]?.name).toBe("Guide PDF");
    expect(storefrontBody.data.digitalAssets[0]?.url).toBeUndefined();
  });
});
