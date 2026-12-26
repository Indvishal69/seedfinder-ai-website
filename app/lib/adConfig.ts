/* Ad network settings (Adsterra).
 *
 * Ad codes are public: they sit in the page source of every site that shows them, so they can be
 * written here or set as Vercel environment variables (Project Settings -> Environment Variables).
 * An empty value means "no ad code yet": that slot shows as a labelled "Advertisement" box.
 *
 * Paste the snippet exactly as Adsterra gives it (Websites -> your site -> Get code).
 */
export const adConfig = {
  /** Social Bar: the script URL from Adsterra's snippet, e.g. https://pl12345.example.com/ab/cd/ef.js */
  socialBarSrc: process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SRC || '',

  /** Banner snippets (the whole <script>...</script> HTML), one per size used on the site. */
  banner: {
    '728x90': process.env.NEXT_PUBLIC_ADSTERRA_BANNER_728X90 || '',
    '320x50': process.env.NEXT_PUBLIC_ADSTERRA_BANNER_320X50 || '',
    '300x250': process.env.NEXT_PUBLIC_ADSTERRA_BANNER_300X250 || '',
  } as Record<string, string>,

  /** Native Banner snippet (the whole HTML: the <script> plus its <div id="container-...">). */
  native: process.env.NEXT_PUBLIC_ADSTERRA_NATIVE || '',
};
