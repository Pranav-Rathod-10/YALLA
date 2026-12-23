import { toast } from '@/components/ui/Toaster';

/** Opens the phone's share menu for a page of this site, or copies the link where there is none. */
export async function shareLink(path: string, text: string): Promise<void> {
  const url = window.location.origin + path;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text, url });
      return;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return; // They closed the menu.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied');
  } catch {
    toast(`Could not copy the link: ${url}`);
  }
}
