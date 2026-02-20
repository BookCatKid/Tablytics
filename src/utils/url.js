export function getDomain(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname || null;
  } catch {
    return null;
  }
}

export function isValidUrl(url) {
  if (!url) return false;

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isPrivateUrl(url) {
  const privatePatterns = [
    /password/i,
    /login/i,
    /signin/i,
    /account/i,
    /bank/i,
    /paypal/i,
    /secure/i,
    /auth/i,
    /admin/i
  ];

  return privatePatterns.some(pattern => pattern.test(url));
}

export function getPath(url) {
  try {
    const parsed = new URL(url);
    return parsed.pathname;
  } catch {
    return null;
  }
}

export function getProtocol(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol.replace(':', '');
  } catch {
    return null;
  }
}
