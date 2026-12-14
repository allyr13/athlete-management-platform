import type { ReactNode } from "react";

import { BrandingProvider } from "./branding-provider";

type TeamBrandingProviderProps = {
  children: ReactNode;

  team: {
    id: string;
    primary_color: string | null;
    secondary_color: string | null;
    logo_url: string | null;
  };

  organizationLogoUrl?: string | null;
};

export function TeamBrandingProvider({
  children,
  team,
  organizationLogoUrl,
}: TeamBrandingProviderProps) {
  const logoUrl =
    team.logo_url ?? organizationLogoUrl ?? null;

  return (
    <BrandingProvider
      key={JSON.stringify([
        team.id,
        team.primary_color,
        team.secondary_color,
        logoUrl,
      ])}
      initialBranding={{
        primaryColor: team.primary_color,
        secondaryColor: team.secondary_color,
        logoUrl,
      }}
    >
      {children}
    </BrandingProvider>
  );
}