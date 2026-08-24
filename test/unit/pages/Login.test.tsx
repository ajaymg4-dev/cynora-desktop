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

import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { PlaceholderAuthProvider } from '../../../cynora/auth/PlaceholderAuthProvider';
import Login from '../../../src/pages/Login';

vi.mock('@/components/WindowControls', () => ({
  default: () => null,
}));

vi.mock('@/host', () => ({
  useHost: () => ({
    electronAPI: {
      getPlatform: () => 'linux',
      closeWindow: vi.fn(),
    },
    ipcRenderer: {
      on: vi.fn(),
      off: vi.fn(),
    },
  }),
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    setAuth: vi.fn(),
    setModelType: vi.fn(),
    setLocalProxyValue: vi.fn(),
    setInitState: vi.fn(),
    setIsFirstLaunch: vi.fn(),
  }),
}));

vi.mock('@/lib/events/appEvents', () => ({
  recordSignInFailed: vi.fn(),
}));

vi.mock('@/api/http', () => ({
  proxyFetchPost: vi.fn(),
}));

describe('Login', () => {
  it('explains that account sign-in is deferred to F2', () => {
    render(
      <MemoryRouter>
        <PlaceholderAuthProvider>
          <Login />
        </PlaceholderAuthProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'layout.log-in' }));

    expect(
      screen.getByText(
        'Cynora account sign-in is not configured in this build. Local mode remains available for development.'
      )
    ).toBeVisible();
  });
});
