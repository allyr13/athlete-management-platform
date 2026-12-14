import { cache } from "react";
import { redirect } from "next/navigation";

import {
  createClient,
} from "@repo/supabase/server";

import {
  getProductContext,
} from "@repo/supabase/context/product";

import type {
  User,
  SupabaseClient,
} from "@supabase/supabase-js";

import type {
  Database,
} from "@repo/supabase";

export const SYNQ_PRODUCT_SLUG = "synq";

type ProductContext = Awaited<
  ReturnType<typeof getProductContext>
>;

export type SynQWorkspace = Omit<
  ProductContext,
  "activeOrganization" | "activeTeam"
> & {
  user: User;

  supabase: SupabaseClient<
    Database,
    "core"
  >;

  activeOrganization: NonNullable<
    ProductContext["activeOrganization"]
  >;

  activeTeam: NonNullable<
    ProductContext["activeTeam"]
  >;
};

export const requireSynQWorkspace = cache(
  async (): Promise<SynQWorkspace> => {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      redirect("/login");
    }

    const context = await getProductContext(
      user.id,
      SYNQ_PRODUCT_SLUG
    );

    if (context.organizations.length === 0) {
      redirect("/onboarding");
    }

    if (!context.activeOrganization) {
      redirect("/organizations");
    }

    if (!context.activeTeam) {
      redirect("/teams");
    }

    if (!context.permissions.canAccess) {
      redirect("/access");
    }

    return {
      ...context,
      user,
      supabase,
      activeOrganization:
        context.activeOrganization,
      activeTeam:
        context.activeTeam,
    };
  }
);

export async function requireSynQCoach():
  Promise<SynQWorkspace> {
  const workspace =
    await requireSynQWorkspace();

  if (!workspace.permissions.canCoach) {
    redirect("/dashboard");
  }

  return workspace;
}

export async function requireSynQManager():
  Promise<SynQWorkspace> {
  const workspace =
    await requireSynQWorkspace();

  if (!workspace.permissions.canManage) {
    redirect("/dashboard");
  }

  return workspace;
}