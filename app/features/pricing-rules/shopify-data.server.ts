import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../../shopify.server";

type AdminApi = Awaited<ReturnType<typeof authenticate.admin>>["admin"];

type ProductNode = {
  id: string;
  title: string;
  tags: string[];
  featuredImage: { url: string } | null;
  priceRangeV2: { minVariantPrice: { amount: string } };
};

type ProductQueryResult = {
  data?: {
    products?: {
      nodes: ProductNode[];
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  errors?: Array<{ message: string }>;
};

type CollectionQueryResult = {
  data?: {
    collections?: {
      nodes: Array<{
        id: string;
        title: string;
        image: { url: string } | null;
      }>;
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  errors?: Array<{ message: string }>;
};

type CollectionProductsQueryResult = {
  data?: {
    collection?: {
      products: {
        nodes: ProductNode[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    } | null;
  };
  errors?: Array<{ message: string }>;
};

function mapProduct(product: ProductNode) {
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
}

async function loadProducts(admin: AdminApi) {
  const products = [];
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

    products.push(...page.nodes.map(mapProduct));
    hasMoreProducts = page.pageInfo.hasNextPage;
    productCursor = page.pageInfo.endCursor;
    if (hasMoreProducts && !productCursor) {
      throw new Error("Shopify GraphQL returned an invalid product cursor.");
    }
  }

  return products;
}

async function loadCollections(admin: AdminApi) {
  const collections = [];
  let collectionCursor: string | null = null;
  let hasMoreCollections = true;
  while (hasMoreCollections) {
    const response = await admin.graphql(
      `#graphql
        query PricingRuleCollections($cursor: String) {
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
    const result = (await response.json()) as CollectionQueryResult;
    if (result.errors?.length || !result.data) {
      throw new Error(
        result.errors?.map(({ message }) => message).join("; ") ??
          "Shopify GraphQL did not return collections.",
      );
    }

    const page = result.data.collections;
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

  return collections.map(({ id, title, image }) => ({
    id,
    title,
    imageUrl: image?.url ?? null,
  }));
}

export async function loadPricingRuleData({ request }: LoaderFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);
  const response = await admin.graphql(
    `#graphql
      query PricingRuleShopCurrency {
        shop {
          currencyCode
        }
      }`,
  );
  const result = (await response.json()) as {
    data?: { shop?: { currencyCode: string } };
    errors?: Array<{ message: string }>;
  };
  if (result.errors?.length || !result.data?.shop) {
    throw new Error(
      result.errors?.map(({ message }) => message).join("; ") ??
        "Shopify GraphQL did not return shop currency.",
    );
  }

  return {
    shop: session.shop,
    currencyCode: result.data.shop.currencyCode,
  };
}

export async function loadCollectionProductsAction({
  request,
}: ActionFunctionArgs) {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "apply-to-scope") {
    const applyTo = formData.get("applyTo");
    if (
      applyTo !== "all" &&
      applyTo !== "products" &&
      applyTo !== "collections" &&
      applyTo !== "tags"
    ) {
      throw new Response("Invalid product scope.", { status: 400 });
    }

    return applyTo === "collections"
      ? {
          intent,
          applyTo,
          collections: await loadCollections(admin),
        }
      : {
          intent,
          applyTo,
          products: await loadProducts(admin),
        };
  }

  if (intent !== "collection-products") {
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
  const collectionResults = await Promise.all(
    collectionIds.map(async (collectionId: string) => {
      const productIds: string[] = [];
      const products: ReturnType<typeof mapProduct>[] = [];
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
              }
            }`,
          { variables: { collectionId, cursor: productCursor } },
        );
        const result = (await response.json()) as CollectionProductsQueryResult;
        if (result.errors?.length || !result.data) {
          throw new Error(
            result.errors?.map(({ message }) => message).join("; ") ??
              "Shopify GraphQL did not return collection products.",
          );
        }
        const page = result.data.collection?.products;
        if (!page) {
          return { collectionId, productIds, products };
        }
        const mappedProducts = page.nodes.map(mapProduct);
        products.push(...mappedProducts);
        productIds.push(...page.nodes.map(({ id }) => id));
        hasMoreProducts = page.pageInfo.hasNextPage;
        productCursor = page.pageInfo.endCursor;
        if (hasMoreProducts && !productCursor) {
          throw new Error(
            "Shopify GraphQL returned an invalid collection product cursor.",
          );
        }
      }
      return { collectionId, productIds, products };
    }),
  );

  for (const result of collectionResults) {
    productsByCollection[result.collectionId] = result.productIds;
  }
  const uniqueProducts = Array.from(
    new Map(
      collectionResults
        .flatMap((result) => result.products)
        .map((product) => [product.id, product]),
    ).values(),
  );
  return {
    intent,
    applyTo: "collections" as const,
    collectionIds,
    products: uniqueProducts,
    productsByCollection,
  };
}
