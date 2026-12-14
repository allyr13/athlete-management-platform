"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";

export type Branding = {
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
};

type BrandingInput = {
  primaryColor?: string | null;
  secondaryColor?: string | null;
  logoUrl?: string | null;
};

type BrandingContextValue = {
  branding: Branding;
  setBranding: (branding: BrandingInput) => void;
  resetBranding: () => void;
};

export const DEFAULT_BRANDING: Branding = {
  primaryColor: "#17452E",
  secondaryColor: "#D5AE4A",
  logoUrl: null,
};

const BrandingContext =
  createContext<BrandingContextValue | null>(null);

function normalizeColor(
  color: string | null | undefined,
  fallback: string
): string {
  if (color && /^#[0-9a-fA-F]{6}$/.test(color)) {
    return color;
  }

  return fallback;
}

function normalizeBranding(
  branding?: BrandingInput
): Branding {
  return {
    primaryColor: normalizeColor(
      branding?.primaryColor,
      DEFAULT_BRANDING.primaryColor
    ),

    secondaryColor: normalizeColor(
      branding?.secondaryColor,
      DEFAULT_BRANDING.secondaryColor
    ),

    logoUrl: branding?.logoUrl ?? null,
  };
}

function getContrastColor(hex: string): string {
  const channels = [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ].map((channel) => {
    const value = channel / 255;

    return value <= 0.04045
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  });

  const luminance =
    0.2126 * channels[0]! +
    0.7152 * channels[1]! +
    0.0722 * channels[2]!;

  return luminance > 0.179
    ? "#000000"
    : "#FFFFFF";
}

type BrandingProviderProps = {
  children: ReactNode;
  initialBranding?: BrandingInput;
};

export function BrandingProvider({
  children,
  initialBranding,
}: BrandingProviderProps) {
  const [branding, setBrandingState] =
    useState<Branding>(() =>
      normalizeBranding(initialBranding)
    );

  function setBranding(value: BrandingInput) {
    setBrandingState(normalizeBranding(value));
  }

  function resetBranding() {
    setBrandingState(
      normalizeBranding(initialBranding)
    );
  }

  const styles = {
    "--primary": branding.primaryColor,
    "--secondary": branding.secondaryColor,

    "--primary-foreground": getContrastColor(
      branding.primaryColor
    ),

    "--secondary-foreground": getContrastColor(
      branding.secondaryColor
    ),

    "--primary-deep":
      "color-mix(in srgb, var(--primary) 75%, black)",

    "--primary-hover":
      "color-mix(in srgb, var(--primary) 85%, black)",

    "--primary-soft":
      "color-mix(in srgb, var(--primary) 10%, var(--surface))",

    "--secondary-soft":
      "color-mix(in srgb, var(--secondary) 15%, var(--surface))",
  } as CSSProperties;

  return (
    <BrandingContext.Provider
      value={{
        branding,
        setBranding,
        resetBranding,
      }}
    >
      <div
        style={styles}
        className="min-h-screen bg-background text-foreground"
      >
        {children}
      </div>
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  const context = useContext(BrandingContext);

  if (!context) {
    throw new Error(
      "useBranding must be used within a BrandingProvider."
    );
  }

  return context;
}