/** Reference descriptions for properties-and-values rules. */
export const PROPERTIES_AND_VALUES = {
  "invalid-default-value": "Custom property default value doesn't match declared syntax.",
  "invalid-fallback-value":
    "A `var()` fallback doesn't match the custom property's declared syntax.",
  "invalid-property-value": "Custom property value doesn't match declared syntax.",
  "invalid-property-syntax":
    "A custom property's syntax descriptor isn't a valid registration syntax.",
  "readonly-redefinition":
    "A `@readonly` or `@frozen` record redefines a property with incompatible values.",
  "sealed-reset-value": "A `@sealed` or `@frozen` record uses a disallowed reset keyword.",
  "unknown-custom-property":
    "A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.",
  "conflicting-token-description":
    "Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.",
  "property-descriptor-conflict":
    "An authored `@property` descriptor conflicts with its CSS `@property` registration.",
} as const;
