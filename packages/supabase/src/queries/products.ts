import { createClient } from "../server";

export async function getProductAccess(
  teamId: string,
  productSlug: string
) {
  const supabase = await createClient();

  // Retrieve the product.
  const {
    data: product,
    error: productError,
  } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      description,
      is_active
    `)
    .eq("slug", productSlug)
    .maybeSingle();

  if (productError) {
    console.error(
      "Unable to retrieve product:",
      JSON.stringify(productError, null, 2)
    );

    throw new Error(
      `Unable to retrieve product: ${productError.message}`
    );
  }

  if (!product) {
    return null;
  }

  // Retrieve the team's subscription.
  const {
    data: productAccess,
    error: accessError,
  } = await supabase
    .from("product_access")
    .select(`
      id,
      team_id,
      product_id,
      sport_id,
      access_status,
      starts_at,
      expires_at
    `)
    .eq("team_id", teamId)
    .eq("product_id", product.id)
    .maybeSingle();

  if (accessError) {
    console.error(
      "Unable to retrieve product access:",
      JSON.stringify(accessError, null, 2)
    );

    throw new Error(
      `Unable to retrieve product access: ${accessError.message}`
    );
  }

  if (!productAccess) {
    return null;
  }

  return {
    ...productAccess,
    product,
  };
}

export async function getProductPermissions(
  teamId: string,
  productSlug: string
) {
  const supabase = await createClient();

  const [
    accessResult,
    coachResult,
    manageResult,
  ] = await Promise.all([
    supabase.rpc("can_access_product", {
      p_team_id: teamId,
      p_product_slug: productSlug,
    }),

    supabase.rpc("can_coach_product", {
      p_team_id: teamId,
      p_product_slug: productSlug,
    }),

    supabase.rpc("can_manage_product", {
      p_team_id: teamId,
      p_product_slug: productSlug,
    }),
  ]);

  const results = [
    {
      permission: "can_access_product",
      error: accessResult.error,
    },
    {
      permission: "can_coach_product",
      error: coachResult.error,
    },
    {
      permission: "can_manage_product",
      error: manageResult.error,
    },
  ];

  for (const result of results) {
    if (result.error) {
      console.error(
        `Unable to retrieve ${result.permission}:`,
        JSON.stringify(result.error, null, 2)
      );

      throw new Error(
        `Unable to retrieve ${result.permission}: ${result.error.message}`
      );
    }
  }

  const canAccess = accessResult.data === true;

  return {
    canAccess,
    canCoach:
      canAccess && coachResult.data === true,
    canManage:
      canAccess && manageResult.data === true,
  };
}

export type ProductAccess = NonNullable<
  Awaited<ReturnType<typeof getProductAccess>>
>;

export type ProductPermissions = Awaited<
  ReturnType<typeof getProductPermissions>
>;