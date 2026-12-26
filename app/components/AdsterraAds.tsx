'use client';

import Script from 'next/script';
import { adConfig } from '../lib/adConfig';

/* Adsterra ad slots. A slot shows as a labelled box until its ad code is set in
   app/lib/adConfig.ts (or the matching NEXT_PUBLIC_ADSTERRA_* variable on Vercel). */

/** Runs an Adsterra snippet inside a sandboxed iframe. Their snippets use document.write, which only
 *  works while a document is loading, so they cannot be injected into the live page; an iframe
 *  also keeps the ad script away from the rest of the site. */
function AdFrame({ html, width, height }: { html: string; width: number | string; height: number }) {
  const doc =
    '<!doctype html><html><head><meta charset="utf-8"><base target="_blank">' +
    '<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style></head>' +
    `<body>${html}</body></html>`;
  return (
    <iframe
      className="ad-frame"
      title="Advertisement"
      srcDoc={doc}
      width={width}
      height={height}
      loading="lazy"
      scrolling="no"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
    />
  );
}

/** Social Bar floats over the page by itself, so it has no box: it only loads Adsterra's script. */
export function AdsterraSocialBar() {
  if (!adConfig.socialBarSrc) return null;
  return <Script id="adsterra-social-bar" src={adConfig.socialBarSrc} strategy="lazyOnload" />;
}

export function AdsterraBannerAd(props: {
  size?: string;
  label?: string;
  className?: string;
}) {
  const { size = '728x90', label = 'Advertisement', className = '' } = props;
  const [width, height] = size.split('x').map(Number);
  const html = adConfig.banner[size];
  return (
    <div
      className={['ad-unit banner-ad', `ad-size-${size}`, className].filter(Boolean).join(' ')}
      aria-label={label}
    >
      <span>{label}</span>
      {html && width && height ? <AdFrame html={html} width={width} height={height} /> : null}
    </div>
  );
}

export function AdsterraNativeBannerAd(props: {
  label?: string;
  className?: string;
}) {
  const { label = 'Sponsored', className = '' } = props;
  return (
    <div className={['ad-unit native-ad', className].filter(Boolean).join(' ')} aria-label={label}>
      <span>{label}</span>
      {adConfig.native ? <AdFrame html={adConfig.native} width="100%" height={280} /> : null}
    </div>
  );
}
