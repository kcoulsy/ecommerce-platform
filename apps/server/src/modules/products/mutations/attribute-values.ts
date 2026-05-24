import { db } from "@ecommerce-platform/db";
import { attributeOptions, attributes } from "@ecommerce-platform/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { validationError } from "../../../lib/api-error";
import type { AttributeRow } from "../types";

export type TypedAttributeValueInput = {
  attributeId: string;
  textValue?: string;
  numberValue?: number;
  booleanValue?: boolean;
  optionId?: string;
  sortOrder?: number;
};

export type ValidatedAttributeValue = {
  attributeId: string;
  textValue?: string;
  numberValue?: number;
  booleanValue?: boolean;
  optionId?: string;
  sortOrder?: number;
};

export async function validateAttributeValues(
  values: TypedAttributeValueInput[],
  options: { sparse: boolean },
) {
  if (values.length === 0) {
    return [];
  }

  const attributeRows = await db
    .select()
    .from(attributes)
    .where(inArray(attributes.id, values.map((value) => value.attributeId)));
  const attributesById = new Map(attributeRows.map((attribute) => [attribute.id, attribute]));
  const seen = new Set<string>();

  for (const value of values) {
    const attribute = attributesById.get(value.attributeId);
    if (!attribute) {
      throw validationError("Attribute value references an unknown attribute", {
        attributeId: value.attributeId,
      });
    }

    if (seen.has(value.attributeId) && !attribute.multiValue) {
      throw validationError("Duplicate attribute values are only allowed for multi-value attributes", {
        attributeId: value.attributeId,
      });
    }
    seen.add(value.attributeId);
  }

  return Promise.all(
    values.map(async (value) => validateAttributeValue(value, attributesById.get(value.attributeId)!, options)),
  );
}

function hasTextValue(value: TypedAttributeValueInput) {
  return value.textValue !== undefined && value.textValue.trim().length > 0;
}

function hasNumberValue(value: TypedAttributeValueInput) {
  return value.numberValue !== undefined;
}

function hasBooleanValue(value: TypedAttributeValueInput) {
  return value.booleanValue !== undefined;
}

function hasOptionValue(value: TypedAttributeValueInput) {
  return value.optionId !== undefined && value.optionId.trim().length > 0;
}

async function validateAttributeValue(
  value: TypedAttributeValueInput,
  attribute: AttributeRow,
  options: { sparse: boolean },
): Promise<ValidatedAttributeValue | null> {
  const supplied = [
    hasTextValue(value),
    hasNumberValue(value),
    hasBooleanValue(value),
    hasOptionValue(value),
  ].filter(Boolean).length;

  if (supplied === 0) {
    return options.sparse ? null : { attributeId: value.attributeId };
  }

  if (supplied > 1) {
    throw validationError("Only one value may be supplied for an attribute", {
      attributeId: value.attributeId,
    });
  }

  if (attribute.valueType === "text") {
    if (!hasTextValue(value)) {
      throw invalidType(attribute);
    }
    return { attributeId: value.attributeId, textValue: value.textValue!.trim(), sortOrder: value.sortOrder };
  }

  if (attribute.valueType === "number") {
    if (!hasNumberValue(value) || !Number.isFinite(value.numberValue)) {
      throw invalidType(attribute);
    }
    return { attributeId: value.attributeId, numberValue: value.numberValue, sortOrder: value.sortOrder };
  }

  if (attribute.valueType === "boolean") {
    if (!hasBooleanValue(value)) {
      throw invalidType(attribute);
    }
    return { attributeId: value.attributeId, booleanValue: value.booleanValue, sortOrder: value.sortOrder };
  }

  if (attribute.valueType === "option") {
    if (!hasOptionValue(value)) {
      throw invalidType(attribute);
    }

    const [option] = await db
      .select({ id: attributeOptions.id })
      .from(attributeOptions)
      .where(
        and(
          eq(attributeOptions.id, value.optionId!),
          eq(attributeOptions.attributeId, value.attributeId),
        ),
      )
      .limit(1);

    if (!option) {
      throw validationError("Option value does not belong to the attribute", {
        attributeId: value.attributeId,
        optionId: value.optionId,
      });
    }

    return { attributeId: value.attributeId, optionId: value.optionId, sortOrder: value.sortOrder };
  }

  throw invalidType(attribute);
}

function invalidType(attribute: AttributeRow) {
  return validationError("Attribute value does not match the attribute type", {
    attributeId: attribute.id,
    valueType: attribute.valueType,
  });
}
