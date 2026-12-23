import { useEffect, useRef } from 'react';

const KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
export const captchaEnabled = Boolean(KEY);

export default function Captcha({ onToken }) {
  const box = useRef(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!KEY) return;
    let widget;
    let cancelled = false;

    const mount = () => {
      if (cancelled || !window.turnstile || !box.current) return;
      widget = window.turnstile.render(box.current, {
        sitekey: KEY,
        callback: (token) => onTokenRef.current(token),
        'expired-callback': () => onTokenRef.current(''),
        'error-callback': () => onTokenRef.current('')
      });
    };

    if (window.turnstile) mount();
    else {
      let script = document.querySelector('script[data-turnstile]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.dataset.turnstile = '1';
        document.head.appendChild(script);
      }
      script.addEventListener('load', mount);
    }

    return () => {
      cancelled = true;
      if (widget !== undefined) window.turnstile?.remove(widget);
    };
  }, []);

  return KEY ? <div ref={box} /> : null;
}
