export function shareOnX(text: string): void {
  const url =
    typeof window !== 'undefined' ? window.location.origin : 'https://one-more-psi.vercel.app';
  const intent = new URL('https://x.com/intent/tweet');
  intent.searchParams.set('text', text);
  intent.searchParams.set('url', url);
  intent.searchParams.set('hashtags', 'OneMoreGame');
  window.open(intent.toString(), '_blank', 'noopener,noreferrer');
}
