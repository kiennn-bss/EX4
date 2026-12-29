import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../../shopify.server";
import type { Product } from "./types";

type ProductQueryResult = {
  data?: {
    products?: {
      nodes: Array<{
        id: string;
        title: string;
        tags: string[];
        featuredImage: { url: string } | null;
        priceRangeV2: { minVariantPrice: { amount: string } };
      }>;
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  errors?: Array<{ message: string }>;
};

type ProductCollectionResult = {
  data?: {
    collection?: {
      products: {
        nodes: Array<{ id: string }>;
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    } | null;
  };
  errors?: Array<{ message: string }>;
};

// Load product details, collections, and currency through GraphQL.
export async function loadPricingRuleData({ request }: LoaderFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);
  const products: Product[] = [];
  let productCursor: string | null = null;
  let hasMoreProducts = true;
  while (hasMoreProducts) {
    const response = await admin.graphql(
      `#graphql
        query PricingRuleProducts($cursor: String) {
          products(first: 250, after: $cursor) {
            nodes {
              id
              title
              tags
              featuredImage {
                url
              }
              priceRangeV2 {
                minVariantPrice {
                  amount
                }
              }
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }`,
      { variables: { cursor: productCursor } },
    );
    const result = (await response.json()) as ProductQueryResult;
    if (result.errors?.length || !result.data) {
      throw new Error(
        result.errors?.map(({ message }) => message).join("; ") ??
          "Shopify GraphQL did not return product data.",
      );
    }
    const page = result.data.products;
    if (!page) {
      throw new Error("Shopify GraphQL did not return products.");
    }

    products.push(
      ...page.nodes.map((product) => {
        const price = Number(product.priceRangeV2.minVariantPrice.amount);
        if (!Number.isFinite(price)) {
          throw new Error(`Shopify returned an invalid price for ${product.id}.`);
        }
        return {
          id: product.id,
          title: product.title,
          imageUrl: product.featuredImage?.url ?? null,
          tags: product.tags,
          price,
        };
      }),
    );
    hasMoreProducts = page.pageInfo.hasNextPage;
    productCursor = page.pageInfo.endCursor;
    if (hasMoreProducts && !productCursor) {
      throw new Error("Shopify GraphQL returned an invalid product cursor.");
    }
  }

  const collections: Array<{
    id: string;
    title: string;
    image?: { url: string } | null;
  }> = [];
  let collectionCursor: string | null = null;
  let hasMoreCollections = true;
  let currencyCode = "USD";
  while (hasMoreCollections) {
    const collectionsResponse = await admin.graphql(
      `#graphql
        query PricingRuleCollections($cursor: String) {
          shop {
            currencyCode
          }
          collections(first: 250, after: $cursor) {
            nodes {
              id
              title
              image {
                url
              }
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }`,
      { variables: { cursor: collectionCursor } },
    );
    const collectionsResult = (await collectionsResponse.json()) as {
      data?: {
        shop?: { currencyCode: string };
        collections?: {
          nodes: Array<{
            id: string;
            title: string;
            image?: { url: string } | null;
          }>;
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
        };
      };
      errors?: Array<{ message: string }>;
    };
    if (collectionsResult.errors?.length || !collectionsResult.data) {
      throw new Error(
        collectionsResult.errors?.map(({ message }) => message).join("; ") ??
          "Shopify GraphQL did not return collection data.",
      );
    }

    currencyCode = collectionsResult.data.shop?.currencyCode ?? currencyCode;
    const page = collectionsResult.data.collections;
    if (!page) {
      throw new Error("Shopify GraphQL did not return collections.");
    }
    collections.push(...page.nodes);
    hasMoreCollections = page.pageInfo.hasNextPage;
    collectionCursor = page.pageInfo.endCursor;
    if (hasMoreCollections && !collectionCursor) {
      throw new Error("Shopify GraphQL returned an invalid collection cursor.");
    }
  }

  return {
    shop: session.shop,
    currencyCode,
    products,
    collections: collections.map(({ id, title, image }) => ({
      id,
      title,
      imageUrl: image?.url ?? null,
    })),
  };
}

// Fetch collection product IDs only for collections selected in the editor.
export async function loadCollectionProductsAction({
  request,
}: ActionFunctionArgs) {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  if (formData.get("intent") !== "collection-products") {
    throw new Response("Unsupported action.", { status: 400 });
  }

  const rawIds = formData.get("collectionIds");
  if (typeof rawIds !== "string") {
    throw new Response("Collection IDs are required.", { status: 400 });
  }
  let collectionIds: unknown;
  try {
    collectionIds = JSON.parse(rawIds);
  } catch {
    throw new Response("Collection IDs must be valid JSON.", { status: 400 });
  }
  if (
    !Array.isArray(collectionIds) ||
    !collectionIds.every((id) => typeof id === "string")
  ) {
    throw new Response("Collection IDs must be an array of strings.", {
      status: 400,
    });
  }

  const productsByCollection: Record<string, string[]> = {};
  await Promise.all(
    collectionIds.map(async (collectionId: string) => {
      const productIds: string[] = [];
      let productCursor: string | null = null;
      let hasMoreProducts = true;
      while (hasMoreProducts) {
        const response = await admin.graphql(
          `#graphql
            query PricingRuleCollectionProducts($collectionId: ID!, $cursor: String) {
              collection(id: $collectionId) {
                products(first: 250, after: $cursor) {
                  nodes {
                    id
                  }
                  pageInfo {
                    hasNextPage
                    endCursor
                  }
                }
              }
            }`,
          { variables: { collectionId, cursor: productCursor } },
        );
        const result = (await response.json()) as ProductCollectionResult;
        if (result.errors?.length || !result.data) {
          throw new Error(
            result.errors?.map(({ message }) => message).join("; ") ??
              "Shopify GraphQL did not return collection products.",
          );
        }
        const page = result.data.collection?.products;
        if (!page) {
          productsByCollection[collectionId] = [];
          return;
        }
        productIds.push(...page.nodes.map(({ id }) => id));
        hasMoreProducts = page.pageInfo.hasNextPage;
        productCursor = page.pageInfo.endCursor;
        if (hasMoreProducts && !productCursor) {
          throw new Error(
            "Shopify GraphQL returned an invalid collection product cursor.",
          );
        }
      }
      productsByCollection[collectionId] = productIds;
    }),
  );

  return { productsByCollection };
}
