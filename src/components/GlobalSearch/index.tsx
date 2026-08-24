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

import { useEffect, useState } from 'react';

import {
  Calculator,
  Calendar,
  FolderOpen,
  HardDrive,
  Search,
  Smile,
} from 'lucide-react';

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from 'react-i18next';
// CYNORA: F4.2 — the palette searches this machine's local index.
import {
  formatSize,
  LocalHit,
  openLocalFile,
  revealLocalFile,
  searchLocal,
} from '../../../cynora/local/localSearch';

export interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchDialog({
  open,
  onOpenChange,
}: GlobalSearchDialogProps) {
  const { t } = useTranslation();
  // CYNORA: F4.2 — local files, searched on this desk. The query never leaves
  // the machine; the index it hits was written through the F4 access gate, so
  // a credential file the file tools refuse cannot surface here either.
  const [query, setQuery] = useState('');
  const [localHits, setLocalHits] = useState<LocalHit[]>([]);
  const [grantedRootCount, setGrantedRootCount] = useState<number | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setLocalHits([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const result = await searchLocal(query);
      if (cancelled) return;
      setLocalHits(result.results);
      setGrantedRootCount(result.grantedRootCount);
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      overlayClassName="backdrop-blur-none"
      contentClassName="border-0 bg-ds-bg-neutral-subtle-default shadow-perfect"
      commandClassName="bg-ds-bg-neutral-subtle-default"
    >
      <DialogTitle className="sr-only">{t('dashboard.search')}</DialogTitle>
      <CommandInput
        placeholder="Type a command or search..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>{t('dashboard.no-results')}</CommandEmpty>
        {/* CYNORA: F4.2 — files on this desk, badged so the origin is never
            ambiguous (the F6 rule, applied early to the one surface that
            already mixes the two worlds). */}
        {localHits.length > 0 && (
          <>
            <CommandGroup heading="Files on this desk">
              {localHits.map((hit) => (
                <CommandItem
                  key={hit.path}
                  value={`local:${hit.path}`}
                  onSelect={() => {
                    onOpenChange(false);
                    void openLocalFile(hit.path);
                  }}
                  className="flex items-center gap-2"
                >
                  <HardDrive className="h-4 w-4 shrink-0" />
                  <span className="truncate">{hit.name}</span>
                  <span className="truncate text-[10px] text-ds-text-neutral-muted-default">
                    {hit.snippet || hit.path}
                  </span>
                  <span className="ml-auto flex shrink-0 items-center gap-2">
                    <span className="text-[10px] text-ds-text-neutral-muted-default">
                      {formatSize(hit.size)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Show ${hit.name} in folder`}
                      className="opacity-70 hover:opacity-100"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenChange(false);
                        void revealLocalFile(hit.path);
                      }}
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}
        {query.trim() !== '' &&
          localHits.length === 0 &&
          grantedRootCount === 0 && (
            <CommandGroup heading="Files on this desk">
              <CommandItem disabled value="local:no-roots">
                <HardDrive className="h-4 w-4" />
                <span className="text-xs">
                  No folders granted yet — grant one in Settings to search this
                  machine.
                </span>
              </CommandItem>
            </CommandGroup>
          )}
        <CommandGroup heading="Today">
          <CommandItem>
            <Calendar />
            <span>{t('dashboard.calendar')}</span>
          </CommandItem>
          <CommandItem>
            <Smile />
            <span>{t('dashboard.search-emoji')}</span>
          </CommandItem>
          <CommandItem>
            <Calculator />
            <span>{t('dashboard.calculator')}</span>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
      </CommandList>
    </CommandDialog>
  );
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  return (
    <>
      <div
        className="no-drag flex h-6 w-60 items-center justify-center space-x-2 rounded-lg bg-ds-bg-neutral-subtle-default"
        onClick={() => setOpen(true)}
      >
        <Search className="h-4 w-4 text-ds-text-neutral-muted-default"></Search>
        <span className="font-inter text-[10px] leading-4 text-ds-text-neutral-muted-default">
          {t('dashboard.search-for-a-task-or-document')}
        </span>
      </div>
      <GlobalSearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
