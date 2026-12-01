'use client';

/* Adsterra ad slots. When real ad tags are configured, inject the ad code
   inside these placeholders. They render as clearly labeled empty slots
   so the layout never breaks. */

export function AdsterraSocialBar() {
  return (
    <div className="ad-unit social-bar-ad" aria-label="Social bar advertisement">
      <span>Advertisement</span>
    </div>
  );
}

export function AdsterraBannerAd(props: {
  size?: string;
  label?: string;
  className?: string;
}) {
  const { label = 'Advertisement', className = '' } = props;
  return (
    <div className={['ad-unit banner-ad', className].filter(Boolean).join(' ')} aria-label={label}>
      <span>{label}</span>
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
    </div>
  );
}
