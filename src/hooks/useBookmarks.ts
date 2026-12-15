import { useCallback, useEffect, useState } from 'react';

const SAVED_ETALASE_KEY = 'minakarta_saved_etalase';
const SAVED_POKDAKAN_KEY = 'minakarta_saved_pokdakan';
const BOOKMARK_SYNC_EVENT = 'minakarta-bookmarks-updated';

function readIdList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeIdList(key: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(BOOKMARK_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function useBookmarks() {
  const [savedEtalaseIds, setSavedEtalaseIds] = useState<string[]>(() =>
    readIdList(SAVED_ETALASE_KEY)
  );
  const [savedPokdakanIds, setSavedPokdakanIds] = useState<string[]>(() =>
    readIdList(SAVED_POKDAKAN_KEY)
  );

  useEffect(() => {
    const sync = () => {
      setSavedEtalaseIds(readIdList(SAVED_ETALASE_KEY));
      setSavedPokdakanIds(readIdList(SAVED_POKDAKAN_KEY));
    };

    window.addEventListener(BOOKMARK_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BOOKMARK_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleEtalaseBookmark = useCallback((id: string) => {
    const current = readIdList(SAVED_ETALASE_KEY);
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    writeIdList(SAVED_ETALASE_KEY, next);
    setSavedEtalaseIds(next);
  }, []);

  const togglePokdakanBookmark = useCallback((id: string) => {
    const current = readIdList(SAVED_POKDAKAN_KEY);
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    writeIdList(SAVED_POKDAKAN_KEY, next);
    setSavedPokdakanIds(next);
  }, []);

  return {
    savedEtalaseIds,
    savedPokdakanIds,
    isEtalaseSaved: useCallback((id: string) => savedEtalaseIds.includes(id), [savedEtalaseIds]),
    isPokdakanSaved: useCallback((id: string) => savedPokdakanIds.includes(id), [savedPokdakanIds]),
    toggleEtalaseBookmark,
    togglePokdakanBookmark,
  };
}
