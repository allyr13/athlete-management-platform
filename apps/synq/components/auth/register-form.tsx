"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  MailCheck,
} from "lucide-react";
import { createClient } from "@repo/supabase/client";

import {
  getPendingInvitation,
  getPostAuthDestination,
} from "../../lib/invitation-session";

export function RegisterForm() {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isRegistered, setIsRegistered] =
    useState(false);

  const [error, setError] = useState<string | null>(
    null
  );

  const inputClass =
    "w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isLoading) return;

    setError(null);

    if (!firstName.trim() || !lastName.trim()) {
      setError("Please enter your first and last name.");
      return;
    }

    if (password.length < 8) {
      setError(
        "Your password must contain at least 8 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

        const hasPendingInvitation =
        Boolean(getPendingInvitation());

        const callbackUrl = new URL(
        "/auth/callback",
        window.location.origin
        );

        if (hasPendingInvitation) {
        callbackUrl.searchParams.set(
            "next",
            "/invite/resume"
        );
        }

        const {
        data,
        error: authError,
        } = await supabase.auth.signUp({
        email: email.trim(),

        password,

        options: {
            data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            },

            emailRedirectTo:
            callbackUrl.toString(),
        },
        });

      if (authError) {
        setError(authError.message);
        return;
      }

      if (data.session) {
        router.replace(
            getPostAuthDestination()
        );

        router.refresh();
      }

      setIsRegistered(true);
    } catch {
      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (isRegistered) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
          <MailCheck className="h-8 w-8 text-primary" />
        </div>

        <div>
          <h3 className="text-xl font-bold">
            Check your email
          </h3>

          <p className="mt-3 text-sm leading-relaxed text-muted">
            If your registration was successful,
            you will receive a confirmation email at{" "}
            <strong>{email}</strong>.
            Follow the instructions to activate
            your account.
          </p>
        </div>

        <Link
          href="/login"
          className="block w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Name fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="firstName"
            className="block text-sm font-medium"
          >
            First name
          </label>

          <input
            id="firstName"
            type="text"
            autoComplete="given-name"
            placeholder="First name"
            value={firstName}
            onChange={(event) =>
              setFirstName(event.target.value)
            }
            required
            disabled={isLoading}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="lastName"
            className="block text-sm font-medium"
          >
            Last name
          </label>

          <input
            id="lastName"
            type="text"
            autoComplete="family-name"
            placeholder="Last name"
            value={lastName}
            onChange={(event) =>
              setLastName(event.target.value)
            }
            required
            disabled={isLoading}
            className={inputClass}
          />
        </div>
      </div>

      {/* Email */}
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-sm font-medium"
        >
          Email address
        </label>

        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="coach@university.edu"
          value={email}
          onChange={(event) =>
            setEmail(event.target.value)
          }
          required
          disabled={isLoading}
          className={inputClass}
        />
      </div>

      {/* Password */}
      <div className="space-y-2">
        <label
          htmlFor="password"
          className="block text-sm font-medium"
        >
          Password
        </label>

        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Create a password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            required
            minLength={8}
            disabled={isLoading}
            className={`${inputClass} pr-12`}
          />

          <button
            type="button"
            onClick={() =>
              setShowPassword(!showPassword)
            }
            aria-label={
              showPassword
                ? "Hide passwords"
                : "Show passwords"
            }
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-4 text-muted hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        <p className="text-xs text-muted">
          Must contain at least 8 characters.
        </p>
      </div>

      {/* Confirm password */}
      <div className="space-y-2">
        <label
          htmlFor="confirmPassword"
          className="block text-sm font-medium"
        >
          Confirm password
        </label>

        <input
          id="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Confirm your password"
          value={confirmPassword}
          onChange={(event) =>
            setConfirmPassword(event.target.value)
          }
          required
          disabled={isLoading}
          className={inputClass}
        />

        {confirmPassword &&
          password !== confirmPassword && (
            <p className="text-xs text-danger">
              Passwords do not match.
            </p>
          )}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating account...
          </>
        ) : (
          "Create account"
        )}
      </button>

      <p className="pt-3 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}