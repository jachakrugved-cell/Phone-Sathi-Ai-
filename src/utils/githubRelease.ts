export const APK_ASSET_FILENAME = 'Phone-Saathi-AI.apk';
export const GITHUB_RELEASE_STORAGE_KEY = 'phone_saathi_github_repo';

export interface GitHubReleaseTargets {
  repoSlug: string | null;
  apkDownloadUrl: string;
  releasesPageUrl: string;
}

const REPO_SLUG_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export function normalizeGitHubReleaseInput(
  rawInput: string
): GitHubReleaseTargets | null {
  const trimmed = rawInput.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!trimmed) return null;

  if (REPO_SLUG_RE.test(trimmed)) {
    return {
      repoSlug: trimmed,
      apkDownloadUrl: `https://github.com/${trimmed}/releases/latest/download/${APK_ASSET_FILENAME}`,
      releasesPageUrl: `https://github.com/${trimmed}/releases/latest`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'github.com') {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');
  const slug = `${owner}/${repo}`;
  if (!REPO_SLUG_RE.test(slug)) return null;

  const isDirectApk =
    segments.length >= 5 &&
    segments[2] === 'releases' &&
    segments[3] === 'download' &&
    parsed.pathname.toLowerCase().endsWith('.apk');

  if (isDirectApk) {
    return {
      repoSlug: slug,
      apkDownloadUrl: parsed.toString(),
      releasesPageUrl: `https://github.com/${slug}/releases`,
    };
  }

  return {
    repoSlug: slug,
    apkDownloadUrl: `https://github.com/${slug}/releases/latest/download/${APK_ASSET_FILENAME}`,
    releasesPageUrl: `https://github.com/${slug}/releases/latest`,
  };
}
