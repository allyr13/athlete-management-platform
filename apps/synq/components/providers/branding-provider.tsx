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

const defaultBranding: Branding = {
  primaryColor: "#17452e",
  secondaryColor: "#d5ae4a",
  logoUrl: null,
};

type BrandingContextType = {
  branding: Branding;
  setBranding: (branding: Branding) => void;
  resetBranding: () => void;
};

const BrandingContext =
  createContext<BrandingContextType | undefined>(
    undefined
  );

export function BrandingProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [branding, setBrandingState] =
    useState<Branding>(defaultBranding);

  function setBranding(branding: Branding) {
    const isHex = (value: string) =>
      /^#[0-9a-fA-F]{6}$/.test(value);

    setBrandingState({
      primaryColor: isHex(branding.primaryColor)
        ? branding.primaryColor
        : defaultBranding.primaryColor,

      secondaryColor: isHex(branding.secondaryColor)
        ? branding.secondaryColor
        : defaultBranding.secondaryColor,

      logoUrl: branding.logoUrl,
    });
  }

  function resetBranding() {
    setBrandingState(defaultBranding);
  }

  const style = {
    "--primary": branding.primaryColor,
    "--secondary": branding.secondaryColor,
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
        style={style}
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
      "useBranding must be used within BrandingProvider."
    );
  }

  return context;
}