import "server-only";

export function isSameOrigin(
  originHeader: string | null,
  requestUrl: string,
  configuredAppUrl?: string,
) {
  if (!originHeader) {
    return false;
  }

  let origin: URL;
  let request: URL;

  try {
    origin = new URL(originHeader);
    request = new URL(requestUrl);
  } catch {
    return false;
  }

  if (origin.protocol !== request.protocol) {
    return false;
  }

  if (origin.host === request.host) {
    return true;
  }

  if (!configuredAppUrl) {
    return false;
  }

  try {
    return origin.origin === new URL(configuredAppUrl).origin;
  } catch {
    return false;
  }
}
