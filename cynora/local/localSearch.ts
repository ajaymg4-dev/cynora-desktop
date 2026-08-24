// ========= Copyright 2025-2026 @ Eigent.ai All Rights Reserved. =========
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
// ========= Copyright 2025-2026 @ Eigent.ai All Rights Reserved. =========

// Renderer access to the local index (plan §F4.2 — the ⌘K palette entry).
//
// The agent reaches the index through `search_local`; the palette reaches it
// through the desk's own loopback backend. Same index, same gate — a file the
// file gate refuses was never indexed, so it cannot appear here either.
//
// Nothing in this module talks to the organisation. That is the point: a user
// searching their own machine from the palette sends no file name anywhere.

import { fetchGet } from '@/api/http';

export type LocalHit = {
  path: string;
  name: string;
  ext: string;
  size: number;
  mtime: number;
  snippet: string;
};

export type LocalSearchResult = {
  results: LocalHit[];
  grantedRootCount: number;
};

const EMPTY: LocalSearchResult = { results: [], grantedRootCount: 0 };

/** Search files on this desk. Never throws — the palette degrades to no rows. */
export async function searchLocal(
  query: string,
  limit = 8
): Promise<LocalSearchResult> {
  if (!query.trim()) return EMPTY;
  try {
    const body: any = await fetchGet('/cynora/local/search', {
      q: query,
      limit,
    });
    return {
      results: Array.isArray(body?.results) ? body.results : [],
      grantedRootCount: Number(body?.granted_root_count) || 0,
    };
  } catch {
    // The local backend may not be up yet. A palette that throws is worse than
    // a palette with one fewer group.
    return EMPTY;
  }
}

/** The folders this desk may read, so the palette can explain an empty result. */
export async function grantedRoots(): Promise<string[]> {
  try {
    const body: any = await fetchGet('/cynora/local/roots');
    return Array.isArray(body?.roots) ? body.roots : [];
  } catch {
    return [];
  }
}

const OS = () =>
  typeof window !== 'undefined' ? (window as any).cynora?.os : undefined;

/** Open a local file with the OS default. No-op outside the packaged desk. */
export async function openLocalFile(path: string): Promise<void> {
  await OS()?.openWith(path);
}

/** Reveal a local file in the OS file manager. */
export async function revealLocalFile(path: string): Promise<void> {
  await OS()?.reveal(path);
}

/** Human-readable size for a palette row. */
export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`;
}
