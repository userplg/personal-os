import { useEffect, type RefObject } from 'react';

/**
 * Points a <video> or <img> at a stored Blob. The temporary URL is created and
 * revoked here, tied to the element's lifetime, so memory is released when the
 * screen closes.
 */
export function useBlobSource(
  ref: RefObject<HTMLVideoElement | HTMLImageElement | null>,
  blob: Blob | null | undefined,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !blob) return;
    const url = URL.createObjectURL(blob);
    element.src = url;
    return () => {
      element.removeAttribute('src');
      if (element instanceof HTMLVideoElement) element.load();
      URL.revokeObjectURL(url);
    };
  }, [ref, blob]);
}
