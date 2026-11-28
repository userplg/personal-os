import { useCallback, useEffect, useState } from 'react';
import { getStorageStatus, type StorageStatus } from '@/core/storage';

/** Storage persistence and usage, refreshed on demand (e.g. after an export). */
export function useStorageStatus(): { status: StorageStatus | null; refresh: () => void } {
  const [status, setStatus] = useState<StorageStatus | null>(null);

  const refresh = useCallback(() => {
    void getStorageStatus().then(setStatus);
  }, []);

  useEffect(() => {
    let active = true;
    void getStorageStatus().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return { status, refresh };
}
