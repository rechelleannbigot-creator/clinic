export function validateStudentPassword({ current, next, confirm }) {
  if (!current || !next || !confirm) return "Please complete all password fields.";
  if (next === current) return "Your new password must be different from your current password.";
  if (next.length < 8 || !/[A-Z]/.test(next) || !/[a-z]/.test(next) || !/[0-9]/.test(next)) {
    return "Your password does not meet the required security standards.";
  }
  if (next !== confirm) return "The new password and confirmation password do not match.";
  return "";
}

export function studentPasswordError(error) {
  const messages = {
    "auth/invalid-credential": "The current password you entered is incorrect.",
    "auth/wrong-password": "The current password you entered is incorrect.",
    "auth/weak-password": "Your password does not meet the required security standards.",
    "auth/password-does-not-meet-requirements": "Your password does not meet the required security standards.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/requires-recent-login": "Your session has expired. Please sign in again.",
    "auth/user-token-expired": "Your session has expired. Please sign in again.",
    "auth/invalid-user-token": "Your session has expired. Please sign in again.",
    "auth/user-disabled": "Your account has been disabled. Please contact the clinic.",
    "auth/session-expired": "Your session has expired. Please sign in again.",
    "auth/network-request-failed": "Unable to connect. Check your internet connection and try again.",
  };
  return messages[error.code] || (error.code ? "Unable to change your password. Please try again." : error.message);
}
