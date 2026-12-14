import { z } from "zod";

export const athleteInputSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(100, "First name is too long."),

  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(100, "Last name is too long."),

  preferredName: z
    .string()
    .trim()
    .max(100, "Preferred name is too long."),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Email address is too long.")
    .refine(
      (value) =>
        value === "" ||
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      {
        message: "Enter a valid email address.",
      }
    ),

  jerseyNumber: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" ||
        /^[0-9]{1,3}$/.test(value),
      {
        message:
          "Jersey number must contain 1–3 digits.",
      }
    ),
});

export type AthleteFormValues = z.infer<
  typeof athleteInputSchema
>;

export const EMPTY_ATHLETE_FORM: AthleteFormValues = {
  firstName: "",
  lastName: "",
  preferredName: "",
  email: "",
  jerseyNumber: "",
};