import type {
  AttributeOptionRow,
  AttributeRow,
  ProductTypeView,
  TypedAttributeValueView,
  TypedVariantAttributeOverrideView,
} from "../types";

export function mapAttribute(attribute: AttributeRow) {
  return {
    id: attribute.id,
    name: attribute.name,
    slug: attribute.slug,
    scope: attribute.scope,
    valueType: attribute.valueType,
    unit: attribute.unit,
    required: attribute.required,
    filterable: attribute.filterable,
    searchable: attribute.searchable,
    multiValue: attribute.multiValue,
    sortOrder: attribute.sortOrder,
    createdAt: attribute.createdAt.toISOString(),
    updatedAt: attribute.updatedAt.toISOString(),
  };
}

export function mapAttributeOption(option: AttributeOptionRow) {
  return {
    id: option.id,
    attributeId: option.attributeId,
    name: option.name,
    slug: option.slug,
    sortOrder: option.sortOrder,
    createdAt: option.createdAt.toISOString(),
    updatedAt: option.updatedAt.toISOString(),
  };
}

export function mapTypedAttributeValue(
  value: TypedAttributeValueView | TypedVariantAttributeOverrideView,
) {
  return {
    attribute: mapAttribute(value.attribute),
    value: {
      textValue: value.textValue,
      numberValue: value.numberValue,
      booleanValue: value.booleanValue,
      option: value.option ? mapAttributeOption(value.option) : null,
    },
  };
}

export function mapProductType(productType: ProductTypeView) {
  return {
    id: productType.id,
    name: productType.name,
    slug: productType.slug,
    description: productType.description,
    kind: productType.kind,
    active: productType.active,
    sortOrder: productType.sortOrder,
    attributes: productType.attributes.map((assignment) => ({
      attribute: mapAttribute(assignment.attribute),
      required: assignment.required,
      sortOrder: assignment.sortOrder,
    })),
    createdAt: productType.createdAt.toISOString(),
    updatedAt: productType.updatedAt.toISOString(),
  };
}
