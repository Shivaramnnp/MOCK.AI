/**
 * MOCK.AI — Supabase Content Client (Project 2)
 *
 * This is a SEPARATE Supabase client from the auth client in services/supabase.ts.
 *
 * Project 1 (auth): VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
 * Project 2 (content): VITE_SUPABASE_CONTENT_URL + VITE_SUPABASE_CONTENT_KEY
 *
 * DO NOT import this file from supabase.ts or mix with auth operations.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const CONTENT_URL: string =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_SUPABASE_CONTENT_URL) ||
  'https://nvvscqxsrechenyqcwli.supabase.co';

const CONTENT_KEY: string =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_SUPABASE_CONTENT_KEY) ||
  'sb_publishable_cPG2lwdWsiWhUTjctYedCw_RKoqOQnW';

/**
 * Returns true if Project 2 environment variables are configured.
 * When false, repositories fall back to local JSON data.
 * In automated test environments (Vitest/Node), defaults to false to prevent
 * unintentional live network requests across worker threads.
 */
export function isContentBackendAvailable(): boolean {
  if (
    typeof process !== 'undefined' &&
    (process.env?.NODE_ENV === 'test' || process.env?.VITEST) &&
    process.env?.MOCK_AI_TEST_LIVE_SUPABASE !== 'true'
  ) {
    return false;
  }
  return Boolean(CONTENT_URL && CONTENT_KEY);
}

/**
 * Supabase client connected to Project 2 (exam content).
 * Returns null when env vars are not configured (local fallback mode).
 */
let _contentClient: SupabaseClient | null = null;

export function getContentClient(): SupabaseClient | null {
  if (!isContentBackendAvailable()) return null;
  if (!_contentClient) {
    _contentClient = createClient(CONTENT_URL, CONTENT_KEY, {
      auth: {
        // No auth operations in Project 2 — disable session persistence
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return _contentClient;
}

/**
 * Returns the base public URL for Supabase Storage in Project 2.
 * Used to construct CDN URLs for exam images.
 */
export function getStorageBaseUrl(): string {
  if (!CONTENT_URL) return '';
  return `${CONTENT_URL}/storage/v1/object/public/exam-assets`;
}

/**
 * Converts a local public asset path to the Supabase Storage CDN URL.
 *
 * Example:
 *   '/exam-assets/gate/2025/cs-1/q5_diag.png'
 *   → 'https://nvvscqxsrechenyqcwli.supabase.co/storage/v1/object/public/exam-assets/gate/2025/cs-1/q5_diag.png'
 *
 * If already a full URL or data URI, returns as-is.
 * Falls back to the original local path when Project 2 is not configured.
 */
export function resolveAssetUrl(localPath: string | null | undefined): string | null {
  if (!localPath) return null;
  // If already a full URL or data URI, return as-is
  if (
    localPath.startsWith('http://') ||
    localPath.startsWith('https://') ||
    localPath.startsWith('data:') ||
    localPath.startsWith('blob:') ||
    localPath.startsWith('//')
  ) {
    return localPath;
  }
  // GATE exam assets are bundled and served directly by Vercel static CDN
  if (localPath.startsWith('/exam-assets/gate') || localPath.startsWith('exam-assets/gate')) {
    return localPath.startsWith('/') ? localPath : `/${localPath}`;
  }

  // In development, serve local static assets directly from Vite dev server
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    return localPath.startsWith('/') ? localPath : `/${localPath}`;
  }

  if (!isContentBackendAvailable()) return localPath;

  // Only SSC CHSL 2023 & 2024 assets are uploaded to Supabase Storage bucket 'exam-assets'.
  // SSC CHSL 2019, 2020, 2021, 2022, 2025 are bundled and served statically by Vercel CDN.
  const normalized = localPath.startsWith('/') ? localPath.slice(1) : localPath;
  const isRemoteStorageAsset =
    normalized.startsWith('exam-assets/ssc/chsl/2023/') ||
    normalized.startsWith('exam-assets/ssc/chsl/2024/');

  if (!isRemoteStorageAsset) {
    return localPath.startsWith('/') ? localPath : `/${localPath}`;
  }

  // Strip leading '/exam-assets/' or 'exam-assets/' prefix since bucket is 'exam-assets'
  const stripped = localPath.replace(/^\/?exam-assets\//, '');
  return `${getStorageBaseUrl()}/${stripped}`;
}

