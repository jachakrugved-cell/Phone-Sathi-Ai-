import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APK_ASSET_FILENAME,
  normalizeGitHubReleaseInput,
} from './githubRelease';

test('normalizeGitHubReleaseInput resolves owner/repo slug to latest release APK URL', () => {
  const res = normalizeGitHubReleaseInput('octocat/phone-saathi-ai');
  assert.deepEqual(res, {
    repoSlug: 'octocat/phone-saathi-ai',
    apkDownloadUrl: `https://github.com/octocat/phone-saathi-ai/releases/latest/download/${APK_ASSET_FILENAME}`,
    releasesPageUrl: 'https://github.com/octocat/phone-saathi-ai/releases/latest',
  });
});

test('normalizeGitHubReleaseInput parses full GitHub repository URL and preserves direct APK links', () => {
  const repoUrl = normalizeGitHubReleaseInput('https://github.com/octocat/phone-saathi-ai/');
  assert.equal(
    repoUrl?.apkDownloadUrl,
    `https://github.com/octocat/phone-saathi-ai/releases/latest/download/${APK_ASSET_FILENAME}`
  );

  const directApk = normalizeGitHubReleaseInput(
    'https://github.com/octocat/phone-saathi-ai/releases/download/v1.0.0/Phone-Saathi-AI.apk'
  );
  assert.equal(
    directApk?.apkDownloadUrl,
    'https://github.com/octocat/phone-saathi-ai/releases/download/v1.0.0/Phone-Saathi-AI.apk'
  );
  assert.equal(
    directApk?.releasesPageUrl,
    'https://github.com/octocat/phone-saathi-ai/releases'
  );
});

test('normalizeGitHubReleaseInput rejects invalid or non-GitHub URLs', () => {
  assert.equal(normalizeGitHubReleaseInput(''), null);
  assert.equal(normalizeGitHubReleaseInput('invalid'), null);
  assert.equal(normalizeGitHubReleaseInput('javascript:alert(1)'), null);
  assert.equal(normalizeGitHubReleaseInput('http://github.com/octocat/app'), null);
  assert.equal(normalizeGitHubReleaseInput('https://example.com/octocat/app'), null);
});
