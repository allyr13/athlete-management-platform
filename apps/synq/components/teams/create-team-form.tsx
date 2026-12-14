"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { createClient } from "@repo/supabase/client";
import type { Sport } from "@repo/supabase/queries/sports";

type CreateTeamFormProps = {
  organizationId: string;
  sports: Sport[];
};

const genders = [
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "coed", label: "Coed" },
  { value: "unspecified", label: "Unspecified" },
];

const competitionLevels = [
  { value: "varsity", label: "Varsity" },
  { value: "junior_varsity", label: "Junior Varsity" },
  { value: "club", label: "Club" },
  { value: "recreational", label: "Recreational" },
  { value: "professional", label: "Professional" },
  { value: "other", label: "Other" },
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

export function CreateTeamForm({
  organizationId,
  sports,
}: CreateTeamFormProps) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [sportId, setSportId] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [gender, setGender] =
    useState("unspecified");

  const [competitionLevel, setCompetitionLevel] =
    useState("varsity");

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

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
      setError("Please enter a team name.");
      return;
    }

    if (!sports.some((sport) => sport.id === sportId)) {
      setError("Please select a valid sport.");
      return;
    }

    if (!normalizedSlug) {
      setError("Please enter a valid team slug.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const { data, error: rpcError } =
        await supabase.rpc("create_team", {
          p_organization_id: organizationId,
          p_sport_id: sportId,
          p_name: normalizedName,
          p_slug: normalizedSlug,
          p_gender: gender,
          p_competition_level: competitionLevel,
        });

      if (rpcError) {
        console.error("Team creation error:", rpcError);

        if (rpcError.code === "23505") {
          setError(
            "A team with this identifier already exists in your organization."
          );
        } else {
          setError(
            "Unable to create your team. Please try again."
          );
        }

        return;
      }

      if (!data) {
        setError("Unable to retrieve your new team.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
          htmlFor="teamName"
          className="block text-sm font-medium"
        >
          Team name
        </label>

        <input
          id="teamName"
          type="text"
          placeholder="Softball"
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
          htmlFor="sport"
          className="block text-sm font-medium"
        >
          Sport
        </label>

        <select
          id="sport"
          value={sportId}
          onChange={(event) =>
            setSportId(event.target.value)
          }
          required
          disabled={isLoading}
          className={inputClass}
        >
          <option value="" disabled>
            Select a sport
          </option>

          {sports.map((sport) => (
            <option key={sport.id} value={sport.id}>
              {sport.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="teamSlug"
          className="block text-sm font-medium"
        >
          Team slug
        </label>

        <input
          id="teamSlug"
          type="text"
          placeholder="softball"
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
          A unique identifier for this team within
          your organization.
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="gender"
          className="block text-sm font-medium"
        >
          Gender
        </label>

        <select
          id="gender"
          value={gender}
          onChange={(event) =>
            setGender(event.target.value)
          }
          required
          disabled={isLoading}
          className={inputClass}
        >
          {genders.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="competitionLevel"
          className="block text-sm font-medium"
        >
          Competition level
        </label>

        <select
          id="competitionLevel"
          value={competitionLevel}
          onChange={(event) =>
            setCompetitionLevel(event.target.value)
          }
          required
          disabled={isLoading}
          className={inputClass}
        >
          {competitionLevels.map((level) => (
            <option
              key={level.value}
              value={level.value}
            >
              {level.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={isLoading || sports.length === 0}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating team...
          </>
        ) : (
          <>
            Create team
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}