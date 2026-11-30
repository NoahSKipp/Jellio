// Decides what the forgot password form does once Jellyfin has answered.
// status is null on success, the HTTP status on a failed request, and
// undefined when the request never got an answer (network error).

export function normalizeResetMode(value) {
  return typeof value === 'string' && value.trim().toLowerCase() === 'email' ? 'email' : 'code';
}

export function screenAfterResetRequest(mode, status) {
  const email = normalizeResetMode(mode) === 'email';
  if (status === null) return email ? 'email-sent' : 'code';
  // Same neutral answer for unknown accounts, so existence is not revealed.
  if (email && typeof status === 'number' && status >= 400 && status < 500) return 'email-sent';
  return 'error';
}
