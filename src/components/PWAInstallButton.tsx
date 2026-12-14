import { Download, ExternalLink, Package, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  GITHUB_RELEASE_STORAGE_KEY,
  normalizeGitHubReleaseInput,
  type GitHubReleaseTargets,
} from '../utils/githubRelease';

function readInitialGitHubTargets(): GitHubReleaseTargets | null {
  const envUrl = import.meta.env.VITE_GITHUB_RELEASE_URL;
  if (typeof envUrl === 'string' && envUrl.trim()) {
    const parsed = normalizeGitHubReleaseInput(envUrl);
    if (parsed) return parsed;
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(GITHUB_RELEASE_STORAGE_KEY);
      if (saved) {
        return normalizeGitHubReleaseInput(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }
  return null;
}

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [releaseTargets, setReleaseTargets] =
    useState<GitHubReleaseTargets | null>(() => readInitialGitHubTargets());
  const [editingRepo, setEditingRepo] = useState(false);
  const [repoInput, setRepoInput] = useState('');
  const [repoError, setRepoError] = useState<string | null>(null);

  useEffect(() => {
    if (releaseTargets?.repoSlug && !repoInput) {
      setRepoInput(releaseTargets.repoSlug);
    }
  }, [releaseTargets, repoInput]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const handleSaveRepo = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = normalizeGitHubReleaseInput(repoInput);
    if (!parsed) {
      setRepoError(
        'Enter a valid GitHub repo (e.g. username/phone-saathi-ai) or https://github.com/... link.'
      );
      return;
    }
    setRepoError(null);
    setReleaseTargets(parsed);
    setEditingRepo(false);
    try {
      window.localStorage.setItem(
        GITHUB_RELEASE_STORAGE_KEY,
        parsed.repoSlug ?? parsed.apkDownloadUrl
      );
    } catch {
      // Ignore storage errors
    }
  };

  const handleClearRepo = () => {
    setReleaseTargets(null);
    setRepoInput('');
    setRepoError(null);
    setEditingRepo(true);
    try {
      window.localStorage.removeItem(GITHUB_RELEASE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        {isInstallable ? 'Install App' : isIOS ? 'Install App' : 'Chrome Install'}
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Phone Saathi AI"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-amber-400/35 bg-[#0A1222] p-6 space-y-4 shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="Phone Saathi AI app icon"
                    className="w-11 h-11 rounded-2xl border border-amber-400/40 object-cover"
                  />
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-100">
                      Install Phone Saathi AI
                    </h2>
                    <p className="text-xs text-slate-400">
                      Chrome Install or Android APK via GitHub Releases
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install dialog"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <div className="rounded-2xl border border-slate-800 bg-[#060B16] p-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                  <p className="font-semibold text-amber-200 flex items-center gap-2">
                    <Smartphone className="w-4 h-4" />
                    Install on iPhone / iPad Safari
                  </p>
                  <p>1. Tap the Share button in Safari&apos;s toolbar.</p>
                  <p>2. Scroll down and tap Add to Home Screen.</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-800 bg-[#060B16] p-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                  <p className="font-semibold text-amber-200 flex items-center gap-2">
                    <Smartphone className="w-4 h-4" />
                    Direct Chrome Install (Zero Setup)
                  </p>
                  <p>1. Open the menu (⋮) in Google Chrome on your phone or desktop.</p>
                  <p>
                    2. Tap <strong>Install app</strong> or{' '}
                    <strong>Add to Home screen</strong> to install Phone Saathi
                    AI directly onto your launcher with its logo.
                  </p>
                </div>
              )}

              {/* GitHub Release APK Section */}
              <div className="rounded-2xl border border-amber-400/25 bg-[#060B16] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-amber-200 flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Android APK (GitHub Release)
                  </p>
                  {releaseTargets && !editingRepo && (
                    <button
                      type="button"
                      onClick={() => setEditingRepo(true)}
                      className="text-[11px] text-slate-400 hover:text-amber-300 cursor-pointer"
                    >
                      Change repo
                    </button>
                  )}
                </div>

                {releaseTargets && !editingRepo ? (
                  <div className="space-y-2.5">
                    <p className="text-slate-300 leading-relaxed">
                      Download the full signed Android{' '}
                      <code className="font-mono text-amber-200">.apk</code>{' '}
                      with overlay, accessibility &amp; foreground service from{' '}
                      <span className="font-mono text-slate-200">
                        {releaseTargets.repoSlug ?? 'GitHub Releases'}
                      </span>
                      .
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={releaseTargets.apkDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs px-3.5 py-2 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download APK (GitHub Release)
                      </a>
                      <a
                        href={releaseTargets.releasesPageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium text-xs px-3 py-2 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Releases Page
                      </a>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveRepo} className="space-y-2.5">
                    <p className="text-slate-300 leading-relaxed">
                      Push this project to GitHub and its automated workflow
                      builds &amp; publishes{' '}
                      <code className="font-mono text-amber-200">
                        Phone-Saathi-AI.apk
                      </code>{' '}
                      under Releases. Link your repo below to enable one-tap APK
                      download:
                    </p>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="github-release-input"
                        className="block text-[11px] font-medium text-slate-400"
                      >
                        GitHub Repository (owner/repo) or Release URL
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="github-release-input"
                          type="text"
                          value={repoInput}
                          onChange={(e) => {
                            setRepoInput(e.target.value);
                            if (repoError) setRepoError(null);
                          }}
                          placeholder="username/phone-saathi-ai"
                          className="flex-1 min-w-0 rounded-xl border border-slate-700 bg-[#0A1222] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs px-3.5 py-2 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Link Release
                        </button>
                      </div>
                      {repoError && (
                        <p role="alert" className="text-[11px] text-rose-300">
                          {repoError}
                        </p>
                      )}
                      {releaseTargets && (
                        <button
                          type="button"
                          onClick={handleClearRepo}
                          className="text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
                        >
                          Clear saved repo
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => {
                      void install().then((ok) => {
                        if (ok) setShowGuide(false);
                      });
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs px-4 py-2.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Install Now
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium text-xs px-4 py-2.5 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
