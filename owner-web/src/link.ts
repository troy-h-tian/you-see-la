// An owner's link is the page's address with the token after "#t=". The part after # never
// reaches the web server, so the token stays out of the host's logs.

export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,64}$/;

export function ownerLink(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/#.*$/, '')}#t=${token}`;
}

export function tokenFromHash(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('t');
  return token && TOKEN_PATTERN.test(token) ? token : null;
}
