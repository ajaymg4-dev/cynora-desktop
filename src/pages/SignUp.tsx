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

import { Button } from '@/components/ui/button';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import background from '@/assets/custom/background.png';
import cynoraLogo from '@/assets/logo/cynora_icon.svg';
import WindowControls from '@/components/WindowControls';
import { useHost } from '@/host';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from 'react-i18next';

// CYNORA: F2.2 — sign-up creates a real Cynora account (email/password, or
// Google where the renderer has a verifiable origin). The eigent-cloud
// invite-code and GitHub paths are gone because the account they created does
// not exist here; the route, the chrome and the placement are unchanged.
import CynoraSignInForm from '../../cynora/auth/CynoraSignInForm';
import { localToken } from '../../cynora/auth/cynoraClient';

const IS_LOCAL_MODE = import.meta.env.VITE_USE_LOCAL_PROXY === 'true';

export default function SignUp() {
  const host = useHost();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { setAuth, setModelType, setInitState, setIsFirstLaunch } =
    useAuthStore();
  const titlebarRef = useRef<HTMLDivElement | null>(null);

  // Local mode: no signup needed, redirect to home
  useEffect(() => {
    if (IS_LOCAL_MODE) {
      navigate('/', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!host?.electronAPI?.getPlatform) {
      return;
    }
    const p = host.electronAPI.getPlatform();
    if (p === 'darwin') {
      titlebarRef.current?.classList.add('mac');
    }
  }, [host]);

  const handleSignedUp = async (identity: {
    email: string;
    full_name: string;
  }) => {
    const token = (await localToken()) || '';
    setAuth({ token, username: identity.full_name, email: identity.email });
    setModelType('custom');
    setInitState('done');
    setIsFirstLaunch(false);
    navigate('/', { replace: true });
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* Titlebar with drag region and window controls */}
      <div
        className="absolute left-0 right-0 top-0 z-50 flex !h-9 items-center justify-between py-1 pl-2"
        id="signup-titlebar"
        ref={titlebarRef}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Center drag region */}
        <div
          className="flex h-full flex-1 items-center"
          style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
        >
          <div className="h-10 flex-1" />
        </div>

        {/* Right window controls */}
        <div
          style={
            {
              WebkitAppRegion: 'no-drag',
              pointerEvents: 'auto',
            } as React.CSSProperties
          }
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <WindowControls />
        </div>
      </div>

      {/* Main content - image extends to top, form has padding */}
      <div
        className={`flex h-full items-center justify-center gap-2 px-1 pb-1 pt-10`}
      >
        <div
          className="flex h-full min-h-0 w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-ds-bg-neutral-subtle-default px-2 pb-2"
          style={{
            backgroundImage: `url(${background})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="relative flex w-80 flex-1 flex-col items-center justify-center pt-8">
            <img
              src={cynoraLogo}
              className="absolute left-1/2 top-10 h-16 w-16 -translate-x-1/2"
            />
            <div className="mb-4 flex items-end justify-between self-stretch">
              <div className="text-heading-lg font-bold text-ds-text-neutral-default-default">
                {t('layout.sign-up')}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/login')}
              >
                {t('layout.login')}
              </Button>
            </div>
            <CynoraSignInForm
              mode="signup"
              onSuccess={handleSignedUp}
              onSwitchMode={() => navigate('/login')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
