export const UI_VARIANT_IDS = ["classic", "refined"] as const;

export type UiVariantId = (typeof UI_VARIANT_IDS)[number];

export const DEFAULT_UI_VARIANT: UiVariantId = "refined";

export interface UiVariantDefinition {
  id: UiVariantId;
  label: string;
  apply: (root: HTMLElement) => void;
}

export const UI_VARIANTS: readonly UiVariantDefinition[] = [
  {
    id: "classic",
    label: "Classic interface",
    apply: root => (root.dataset.uiVariant = "classic")
  },
  {
    id: "refined",
    label: "Refined interface",
    apply: root => (root.dataset.uiVariant = "refined")
  }
];

export function isUiVariantId(value: unknown): value is UiVariantId {
  return typeof value === "string" && UI_VARIANT_IDS.includes(value as UiVariantId);
}

export function resolveUiVariant(value: unknown): UiVariantId {
  return isUiVariantId(value) ? value : DEFAULT_UI_VARIANT;
}

export function getUiVariantDefinition(id: UiVariantId): UiVariantDefinition {
  return UI_VARIANTS.find(variant => variant.id === id) ?? UI_VARIANTS[1];
}

export function applyUiVariant(value: unknown, root = document.documentElement): UiVariantId {
  const variant = resolveUiVariant(value);
  getUiVariantDefinition(variant).apply(root);
  return variant;
}
