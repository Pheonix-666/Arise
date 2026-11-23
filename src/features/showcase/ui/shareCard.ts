export enum ShareResult {
  SHARED = 'SHARED',
  DOWNLOADED = 'DOWNLOADED',
  DISMISSED = 'DISMISSED',
  FAILED = 'FAILED',
}

export function canShareFiles(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  if (!navigator.share || !navigator.canShare) {
    return false;
  }
  try {
    const testFile = new File([''], 'test.png', { type: 'image/png' });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareOrDownloadCard(
  blob: Blob,
  headline: string
): Promise<ShareResult> {
  const safeTitle = headline.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
  const filename = `arise_${safeTitle}_${Date.now()}.png`;

  if (canShareFiles()) {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      await navigator.share({
        title: 'ARISE Hunter Achievement',
        text: `ARISE // System Record: ${headline}`,
        files: [file],
      });
      return ShareResult.SHARED;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return ShareResult.DISMISSED;
      }
      console.warn('Native file share failed, falling back to download:', err);
      downloadBlob(blob, filename);
      return ShareResult.DOWNLOADED;
    }
  }

  // Fallback for browsers / desktops without file sharing support
  downloadBlob(blob, filename);
  return ShareResult.DOWNLOADED;
}
