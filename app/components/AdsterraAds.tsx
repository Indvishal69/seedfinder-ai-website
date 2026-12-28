'use client';

import { useEffect, useRef } from 'react';
import { adConfig, type BannerSize } from '../lib/adConfig';

/* Adsterra ad slots. The ad keys live in app/lib/adConfig.ts.

   Banner and Native units each run inside their own small iframe. Adsterra's scripts use
   document.write, which only works while a document is loading, and an iframe per slot also lets
   the same unit appear several times on one page (a Native Banner looks for one fixed element id,
   so two of them in the same document would fight over it). */

const CLOSE = '</scr' + 'ipt>';
const FRAME_CSS =
  'html,body{margin:0;padding:0;overflow:hidden;background:transparent;width:100%}' +
  'body{display:flex;align-items:center;justify-content:center}';

function bannerDoc(key: string, width: number, height: number) {
  return (
    `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>${FRAME_CSS}html,body{height:100%}</style></head><body>` +
    `<script>atOptions={'key':'${key}','format':'iframe','height':${height},'width':${width},'params':{}};${CLOSE}` +
    `<script src="https://${adConfig.bannerHost}/${key}/invoke.js">${CLOSE}</body></html>`
  );
}

function nativeDoc(key: string, src: string) {
  return (
    `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>${FRAME_CSS}body{display:block}</style></head><body>` +
    `<script async data-cfasync="false" src="${src}">${CLOSE}<div id="container-${key}"></div></body></html>`
  );
}

/** Social Bar floats over the page by itself, so it has no box: it only loads Adsterra's script. */
export function AdsterraSocialBar() {
  useEffect(() => {
    if (!adConfig.enabled || !adConfig.socialBarSrc) return;
    if (document.getElementById('adsterra-socialbar-script')) return;
    const script = document.createElement('script');
    script.id = 'adsterra-socialbar-script';
    script.src = adConfig.socialBarSrc;
    document.body.appendChild(script);
  }, []);
  return null;
}

export function AdsterraBannerAd(props: { size?: string; label?: string; className?: string }) {
  const { size = '728x90', label = 'Advertisement', className = '' } = props;
  const ad = adConfig.banner[size as BannerSize];
  return (
    <div
      className={['ad-unit banner-ad', `ad-size-${size}`, className].filter(Boolean).join(' ')}
      role="complementary"
      aria-label={label}
    >
      <span>{label}</span>
      {adConfig.enabled && ad ? (
        <iframe
          className="ad-frame"
          title={`${label} ${size}`}
          srcDoc={bannerDoc(ad.key, ad.width, ad.height)}
          width={ad.width}
          height={ad.height}
          loading="lazy"
          scrolling="no"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : null}
    </div>
  );
}

export function AdsterraNativeBannerAd(props: { label?: string; className?: string }) {
  const { label = 'Sponsored', className = '' } = props;
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  /* The Native Banner fills the frame after it loads, and its height depends on what it shows, so the
     frame is resized to fit its content for a little while after it appears. */
  useEffect(() => {
    if (!adConfig.enabled) return;
    const frame = frameRef.current;
    if (!frame) return;
    let tries = 0;
    const fit = () => {
      try {
        const body = frame.contentDocument?.body;
        const height = body ? Math.ceil(body.scrollHeight) : 0;
        if (height > 40) frame.style.height = `${Math.min(height, 700)}px`;
      } catch {
        /* the frame is not readable: keep its default height */
      }
      if (++tries >= 40) window.clearInterval(timer);
    };
    const timer = window.setInterval(fit, 500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className={['ad-unit native-ad', className].filter(Boolean).join(' ')}
      role="complementary"
      aria-label={label}
    >
      <span>{label}</span>
      {adConfig.enabled ? (
        <iframe
          ref={frameRef}
          className="ad-frame native-frame"
          title={label}
          srcDoc={nativeDoc(adConfig.native.key, adConfig.native.src)}
          loading="lazy"
          scrolling="no"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : null}
    </div>
  );
}
