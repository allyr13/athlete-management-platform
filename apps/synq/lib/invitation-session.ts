const INVITATION_STORAGE_KEY =
  "synq_pending_invitation";

export function isValidInvitationToken(
  token: string
): boolean {
  return /^[0-9a-f]{64}$/.test(token);
}

export function savePendingInvitation(
  token: string
): boolean {
  if (
    typeof window === "undefined" ||
    !isValidInvitationToken(token)
  ) {
    return false;
  }

  try {
    window.sessionStorage.setItem(
      INVITATION_STORAGE_KEY,
      token
    );

    return true;
  } catch {
    return false;
  }
}

export function getPendingInvitation():
  string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const token =
      window.sessionStorage.getItem(
        INVITATION_STORAGE_KEY
      );

    if (
      !token ||
      !isValidInvitationToken(token)
    ) {
      return null;
    }

    return token;
  } catch {
    return null;
  }
}

export function clearPendingInvitation() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.removeItem(
      INVITATION_STORAGE_KEY
    );
  } catch {
    // Storage may be unavailable.
  }
}

export function captureInvitationToken():
  string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const fragment = window.location.hash
    .replace(/^#/, "");

  const params =
    new URLSearchParams(fragment);

  const token = params.get("token");

  if (token !== null) {
    if (!isValidInvitationToken(token)) {
      clearPendingInvitation();

      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname +
          window.location.search
      );

      return null;
    }

    const saved =
      savePendingInvitation(token);

    // Remove the fragment from the address bar
    // only if the token was retained successfully.

    if (saved) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname +
          window.location.search
      );
    }

    return token;
  }

  return getPendingInvitation();
}

export function getPostAuthDestination():
  string {
  return getPendingInvitation()
    ? "/invite"
    : "/dashboard";
}