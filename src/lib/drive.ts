const DRIVE_PATTERNS = [
  /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
  /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/,
  /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/,
];

/**
 * Converts a Google Drive share link into a direct image URL (`lh3.googleusercontent.com`),
 * while leaving local paths (e.g. `/photos/1.svg`) and direct image URLs untouched.
 */
export function resolvePhotoSrc(srcOrUrl: string, width = 1200): string {
  const trimmed = srcOrUrl.trim();
  for (const pattern of DRIVE_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match?.[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}=w${width}`;
    }
  }
  return trimmed;
}
