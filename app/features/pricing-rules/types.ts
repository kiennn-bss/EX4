export type ApplyTo = "all" | "products" | "collections" | "tags";
export type PickerKind = "products" | "collections" | "tags";
export type PriceMode = "fixed" | "amount" | "percentage";

export type Product = {
  id: string;
  title: string;
  imageUrl: string | null;
  tags: string[];
  price: number;
};

export type Collection = {
  id: string;
  title: string;
  imageUrl: string | null;
};

export type PickerItem = {
  id: string;
  title: string;
  imageUrl: string | null;
};

export type PricingRule = {
  id: string;
  name: string;
  priority: number;
  enabled: boolean;
  applyTo: ApplyTo | null;
  productIds: string[];
  collectionIds: string[];
  tags: string[];
  priceMode: PriceMode | null;
  amount: number | null;
};
