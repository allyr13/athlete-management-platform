"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@repo/supabase/client";

const organizationTypes = [
  { value: "university", label: "University" },
  { value: "high_school", label: "High School" },
  { value: "middle_school", label: "Middle School" },
  { value: "club", label: "Club" },
  { value: "professional", label: "Professional" },
  { value: "independent", label: "Independent" },
  { value: "other", label: "Other" },
];

const timezones = [
  {
    value: "America/New_York",
    label: "Eastern Time",
  },
  {
    value: "America/Chicago",
    label: "Central Time",
  },
  {
    value: "America/Denver",
    label: "Mountain Time",
  },
  {
    value: "America/Phoenix",
    label: "Arizona Time",
  },
  {
    value: "America/Los_Angeles",
    label: "Pacific Time",
  },
  {
    value: "America/Anchorage",
    label: "Alaska Time",
  },
  {
    value: "Pacific/Honolulu",
    label: "Hawaii Time",
  },
];

function generateSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CreateOrganizationForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [organizationType, setOrganizationType] =
    useState("university");

  const [timezone, setTimezone] =
    useState("America/Chicago");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    null
  );

  const inputClass =
    "w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

  function handleNameChange(value: string) {
    setName(value);

    if (!slugEdited) {
      setSlug(generateSlug(value));
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isLoading) return;

    setError(null);

    const normalizedName = name.trim();
    const normalizedSlug = generateSlug(slug);

    if (!normalizedName) {
      setError("Please enter an organization name.");
      return;
    }

    if (!normalizedSlug) {
      setError("Please enter a valid organization slug.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const { data, error: rpcError } =
        await supabase.rpc("create_organization", {
          p_name: normalizedName,
          p_slug: normalizedSlug,
          p_organization_type: organizationType,
          p_timezone: timezone,
        });

      if (rpcError) {
        console.error(
          "Organization creation error:",
          rpcError
        );

        if (rpcError.code === "23505") {
          setError(
            "This organization identifier is already in use. Please choose a different slug."
          );
        } else {
          setError(
            "Unable to create your organization. Please try again."
          );
        }

        return;
      }

      if (!data) {
        setError(
          "Unable to retrieve your new organization."
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor="organizationName"
          className="block text-sm font-medium"
        >
          Organization name
        </label>

        <input
          id="organizationName"
          type="text"
          placeholder="Oklahoma Baptist University"
          value={name}
          onChange={(event) =>
            handleNameChange(event.target.value)
          }
          required
          maxLength={150}
          disabled={isLoading}
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="organizationType"
          className="block text-sm font-medium"
        >
          Organization type
        </label>

        <select
          id="organizationType"
          value={organizationType}
          onChange={(event) =>
            setOrganizationType(event.target.value)
          }
          required
          disabled={isLoading}
          className={inputClass}
        >
          {organizationTypes.map((type) => (
            <option
              key={type.value}
              value={type.value}
            >
              {type.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="organizationSlug"
          className="block text-sm font-medium"
        >
          Organization slug
        </label>

        <input
          id="organizationSlug"
          type="text"
          placeholder="oklahoma-baptist-university"
          value={slug}
          onChange={(event) => {
            setSlugEdited(true);
            setSlug(event.target.value);
          }}
          onBlur={() => setSlug(generateSlug(slug))}
          required
          maxLength={150}
          disabled={isLoading}
          className={inputClass}
        />

        <p className="text-xs text-muted">
          A unique identifier for your organization.
          Use lowercase letters, numbers, and hyphens.
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="timezone"
          className="block text-sm font-medium"
        >
          Time zone
        </label>

        <select
          id="timezone"
          value={timezone}
          onChange={(event) =>
            setTimezone(event.target.value)
          }
          required
          disabled={isLoading}
          className={inputClass}
        >
          {timezones.map((zone) => (
            <option
              key={zone.value}
              value={zone.value}
            >
              {zone.label} — {zone.value}
            </option>
          ))}
        </select>

        <p className="text-xs text-muted">
          Used when displaying practices, classes,
          and other scheduled events.
        </p>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating organization...
          </>
        ) : (
          <>
            Create organization
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}