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

import type { Mode, ThemeSeedV2 } from '../../src/lib/themeTokens/types';

export const CYNORA_THEME_ID = 'cynora';

/**
 * Cynora's existing palette mapped onto Eigent's three semantic seed axes.
 * The token engine derives all component roles and enforces their contrast.
 */
export const CYNORA_THEME_SEEDS: Record<Mode, ThemeSeedV2> = {
  light: {
    accent: '#16734a',
    background: '#f5f7f5',
    ink: '#17231d',
  },
  dark: {
    accent: '#16734a',
    background: '#17231d',
    ink: '#f5f7f5',
  },
};

export function normalizeCynoraThemeId(themeId: unknown): string {
  return typeof themeId !== 'string' || themeId === 'eigent'
    ? CYNORA_THEME_ID
    : themeId;
}
