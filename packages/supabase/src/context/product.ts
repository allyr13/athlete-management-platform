import { getTeamContext } from "./team";

import {
  getProductAccess,
  getProductPermissions,
} from "../queries/products";

export async function getProductContext(
  userId: string,
  productSlug: string
) {
  const teamContext = await getTeamContext(userId);

  const { activeTeam } = teamContext;

  if (!activeTeam) {
    return {
      ...teamContext,
      productSlug,
      productAccess: null,
      permissions: {
        canAccess: false,
        canCoach: false,
        canManage: false,
      },
    };
  }

  const [productAccess, permissions] =
    await Promise.all([
      getProductAccess(
        activeTeam.id,
        productSlug
      ),

      getProductPermissions(
        activeTeam.id,
        productSlug
      ),
    ]);

  return {
    ...teamContext,
    productSlug,
    productAccess,
    permissions,
  };
}