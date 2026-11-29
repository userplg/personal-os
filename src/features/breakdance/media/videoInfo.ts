export interface VideoInfo {
  durationSeconds: number | null;
  /** A small JPEG of an early frame, or null if the browser couldn't make one. */
  thumbnail: Blob | null;
}

const THUMBNAIL_WIDTH = 320;
const TIMEOUT_MS = 8000;

function waitFor(target: HTMLVideoElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(
      () => reject(new Error(`Timed out waiting for ${event}`)),
      TIMEOUT_MS,
    );
    target.addEventListener(
      event,
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    target.addEventListener(
      'error',
      () => {
        window.clearTimeout(timer);
        reject(new Error('The video could not be read'));
      },
      { once: true },
    );
  });
}

/**
 * Reads a clip's length and grabs a thumbnail, entirely on the device. Never
 * throws: a clip the browser can't decode still gets stored, just without these.
 */
export async function readVideoInfo(file: Blob): Promise<VideoInfo> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  let durationSeconds: number | null = null;
  let thumbnail: Blob | null = null;

  try {
    video.src = url;
    video.load();
    await waitFor(video, 'loadeddata');
    if (Number.isFinite(video.duration)) durationSeconds = video.duration;

    video.currentTime = Math.min(0.5, (durationSeconds ?? 1) / 3);
    await waitFor(video, 'seeked');

    if (video.videoWidth > 0 && video.videoHeight > 0) {
      const scale = Math.min(1, THUMBNAIL_WIDTH / video.videoWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      thumbnail = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.72),
      );
    }
  } catch {
    // Keep whatever was read; the clip is still worth storing.
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
  return { durationSeconds, thumbnail };
}
