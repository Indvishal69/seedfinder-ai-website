/* Ad network settings (Adsterra).
 *
 * These are the ad units the site used before: three banner sizes, one Native Banner and the Social Bar.
 * Ad keys are public values (they sit in the page source of every site that shows them), so they live
 * here. To use other units, or to switch ads off, set these on Vercel (Project Settings -> Environment
 * Variables) and redeploy. Each one is optional:
 *
 *   NEXT_PUBLIC_ADS_ENABLED=false                 hide every ad and keep only the empty "Advertisement" boxes
 *   NEXT_PUBLIC_ADSTERRA_KEY_728X90=<key>         banner keys (from Adsterra -> Websites -> Get code)
 *   NEXT_PUBLIC_ADSTERRA_KEY_320X50=<key>
 *   NEXT_PUBLIC_ADSTERRA_KEY_300X250=<key>
 *   NEXT_PUBLIC_ADSTERRA_NATIVE_KEY=<key>         Native Banner key
 *   NEXT_PUBLIC_ADSTERRA_NATIVE_SRC=<url>         full Native Banner script URL, if it is not on the default host
 *   NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SRC=<url>     full Social Bar script URL
 */
const clean = (value?: string) => (value || '').trim();

export type BannerSize = '728x90' | '320x50' | '300x250';

const NATIVE_KEY = clean(process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_KEY) || 'b21f0bc7fe4546ce2792dd351e1cba84';

export const adConfig = {
  enabled: clean(process.env.NEXT_PUBLIC_ADS_ENABLED).toLowerCase() !== 'false',

  /** Social Bar: a script that floats its own bar over the page. */
  socialBarSrc:
    clean(process.env.NEXT_PUBLIC_ADSTERRA_SOCIAL_BAR_SRC) ||
    'https://pl29740360.effectivecpmnetwork.com/da/24/7f/da247f3f837155a17e1a9b96a8e47935.js',

  /** Banner units: one key per size. */
  bannerHost: 'www.highperformanceformat.com',
  banner: {
    '728x90': {
      width: 728,
      height: 90,
      key: clean(process.env.NEXT_PUBLIC_ADSTERRA_KEY_728X90) || '062a26199a8ebab0c9f01d6d06e60b59',
    },
    '320x50': {
      width: 320,
      height: 50,
      key: clean(process.env.NEXT_PUBLIC_ADSTERRA_KEY_320X50) || '2a72b9e22875acd809211db676d513d7',
    },
    '300x250': {
      width: 300,
      height: 250,
      key: clean(process.env.NEXT_PUBLIC_ADSTERRA_KEY_300X250) || 'be17d4f72a8d115fb5dd53e407d84fca',
    },
  } as Record<BannerSize, { width: number; height: number; key: string }>,

  /** Native Banner unit. */
  native: {
    key: NATIVE_KEY,
    src:
      clean(process.env.NEXT_PUBLIC_ADSTERRA_NATIVE_SRC) ||
      `https://pl29740361.effectivecpmnetwork.com/${NATIVE_KEY}/invoke.js`,
  },
};
