export interface ShareTarget { id: string; label: string; href: string }

/** Links that open each network's own "share this" window: no scripts from third parties on the page. */
export const shareLinks = (url: string, title: string): ShareTarget[] => {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return [
    { id: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { id: 'x', label: 'X', href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
    { id: 'telegram', label: 'Telegram', href: `https://t.me/share/url?url=${u}&text=${t}` },
    { id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
    { id: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  ];
};
