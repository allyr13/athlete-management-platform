"use server";

import { revalidatePath } from "next/cache";

import type {
  CreateAcademicTermInput,
  UpdateAcademicTermInput,
} from "@repo/supabase/types/academic-terms";

import {
  requireSynQWorkspace,
} from "../../../lib/workspace";

import {
  academicTermInputSchema,
  updateAcademicTermSchema,
  archiveAcademicTermSchema,
} from "../../../lib/academic-term-validation";

// =========================================================
// RESULT TYPES
// =========================================================

export type CreateAcademicTermResult =
  | {
      success: true;
      termId: string;
    }
  | {
      success: false;
      error: string;
    };

export type UpdateAcademicTermResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

// =========================================================
// DATABASE ERROR MAPPING
// =========================================================

function getAcademicTermError(
  message: string,
  fallback: string
): string {
  const knownErrors: Record<string, string> = {
    "Authentication required":
      "Please sign in again.",

    "Permission denied":
      "You do not have permission to manage academic terms.",

    "Academic term unavailable":
      "This academic term is unavailable.",

    "Invalid academic term name":
      "Enter a valid academic term name.",

    "Invalid academic term type":
      "Select a valid academic term type.",

    "Invalid academic term dates":
      "Enter a valid academic term date range.",

    "Academic term description is too long":
      "Description cannot exceed 1,000 characters.",

    "Academic term name already exists":
      "An academic term with this name already exists.",

    "Restore this academic term before editing":
      "Restore this academic term before editing.",

    "Invalid academic term archive status":
      "Invalid academic term archive status.",
    
    "Academic term is currently selected by one or more teams":
    "This academic term is currently being used " +
    "by one or more teams. Change or clear their " +
    "working academic term before archiving it."
  };

  return knownErrors[message] ?? fallback;
}

// =========================================================
// MANAGEMENT WORKSPACE
// =========================================================

async function getManagementWorkspace(
  organizationId: string
) {
  const workspace =
    await requireSynQWorkspace();

  if (
    organizationId !==
    workspace.activeOrganization.id
  ) {
    return {
      success: false as const,
      error:
        "Your active organization has changed. Refresh the page and try again.",
    };
  }

  const { data, error } =
    await workspace.supabase
      .schema("synq")
      .rpc(
        "can_manage_academic_terms",
        {
          p_organization_id:
            workspace.activeOrganization.id,
        }
      );

  if (error) {
    return {
      success: false as const,
      error:
        "Unable to verify academic term permissions.",
    };
  }

  if (data !== true) {
    return {
      success: false as const,
      error:
        "You do not have permission to manage academic terms.",
    };
  }

  return {
    success: true as const,
    workspace,
  };
}

// =========================================================
// REVALIDATE ACADEMIC TERM PAGES
// =========================================================

function revalidateAcademicTermPages() {
  revalidatePath("/academic-terms");
  revalidatePath("/dashboard");
  revalidatePath("/class-schedules");
  revalidatePath("/availability");
  revalidatePath("/schedule");
}

// =========================================================
// CREATE ACADEMIC TERM
// =========================================================

export async function createAcademicTerm(
  organizationId: string,
  input: CreateAcademicTermInput
): Promise<CreateAcademicTermResult> {
  const authorization =
    await getManagementWorkspace(
      organizationId
    );

  if (!authorization.success) {
    return authorization;
  }

  const {
    supabase,
    activeOrganization,
  } = authorization.workspace;

  const validation =
    academicTermInputSchema.safeParse(
      input
    );

  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ??
        "Invalid academic term information.",
    };
  }

  const values = validation.data;

  const { data, error } = await supabase
    .schema("synq")
    .rpc("create_academic_term", {
      p_organization_id:
        activeOrganization.id,

      p_name: values.name,

      p_term_type: values.termType,

      p_start_date: values.startDate,

      p_end_date: values.endDate,

      ...(values.description
        ? {
            p_description:
              values.description,
          }
        : {}),
    });

  if (error) {
    return {
      success: false,
      error: getAcademicTermError(
        error.message,
        "Unable to create academic term."
      ),
    };
  }

  if (!data) {
    return {
      success: false,
      error:
        "Unable to confirm academic term creation. Refresh before retrying.",
    };
  }

  revalidateAcademicTermPages();

  return {
    success: true,
    termId: data,
  };
}

// =========================================================
// UPDATE ACADEMIC TERM
// =========================================================

export async function updateAcademicTerm(
  organizationId: string,
  input: UpdateAcademicTermInput
): Promise<UpdateAcademicTermResult> {
  const authorization =
    await getManagementWorkspace(
      organizationId
    );

  if (!authorization.success) {
    return authorization;
  }

  const {
    supabase,
    activeOrganization,
  } = authorization.workspace;

  const validation =
    updateAcademicTermSchema.safeParse(
      input
    );

  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ??
        "Invalid academic term information.",
    };
  }

  const values = validation.data;

  // Verify that the term belongs to
  // the currently selected organization.

  const {
    data: term,
    error: termError,
  } = await supabase
    .schema("synq")
    .from("academic_terms")
    .select("id, is_archived")
    .eq("id", values.termId)
    .eq(
      "organization_id",
      activeOrganization.id
    )
    .maybeSingle();

  if (termError || !term) {
    return {
      success: false,
      error:
        "This academic term is unavailable in your current organization.",
    };
  }

  if (term.is_archived) {
    return {
      success: false,
      error:
        "Restore this academic term before editing.",
    };
  }

  const { data, error } = await supabase
    .schema("synq")
    .rpc("update_academic_term", {
      p_term_id: term.id,

      p_name: values.name,

      p_term_type: values.termType,

      p_start_date: values.startDate,

      p_end_date: values.endDate,

      // An empty string clears the
      // existing description.
      p_description: values.description,
    });

  if (error) {
    return {
      success: false,
      error: getAcademicTermError(
        error.message,
        "Unable to update academic term."
      ),
    };
  }

  if (data !== true) {
    return {
      success: false,
      error:
        "Unable to confirm academic term update.",
    };
  }

  revalidateAcademicTermPages();

  return {
    success: true,
  };
}

// =========================================================
// ARCHIVE OR RESTORE ACADEMIC TERM
// =========================================================

export async function setAcademicTermArchived(
  organizationId: string,
  termId: string,
  isArchived: boolean
): Promise<UpdateAcademicTermResult> {
  const authorization =
    await getManagementWorkspace(
      organizationId
    );

  if (!authorization.success) {
    return authorization;
  }

  const {
    supabase,
    activeOrganization,
  } = authorization.workspace;

  const validation =
    archiveAcademicTermSchema.safeParse({
      termId,
      isArchived,
    });

  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ??
        "Invalid academic term archive request.",
    };
  }

  const {
    data: term,
    error: termError,
  } = await supabase
    .schema("synq")
    .from("academic_terms")
    .select("id, is_archived")
    .eq("id", validation.data.termId)
    .eq(
      "organization_id",
      activeOrganization.id
    )
    .maybeSingle();

  if (termError || !term) {
    return {
      success: false,
      error:
        "This academic term is unavailable in your current organization.",
    };
  }

  if (
    term.is_archived ===
    validation.data.isArchived
  ) {
    return {
      success: true,
    };
  }

  const { data, error } = await supabase
    .schema("synq")
    .rpc(
      "set_academic_term_archived",
      {
        p_term_id: term.id,

        p_is_archived:
          validation.data.isArchived,
      }
    );

  if (error) {
    return {
      success: false,
      error: getAcademicTermError(
        error.message,
        "Unable to change academic term archive status."
      ),
    };
  }

  if (data !== true) {
    return {
      success: false,
      error:
        "Unable to confirm academic term archive status.",
    };
  }

  revalidateAcademicTermPages();

  return {
    success: true,
  };
}