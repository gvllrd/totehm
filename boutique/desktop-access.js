// The server handles advertised mobile devices. This also catches touch-only
// browsers using a desktop user agent, such as iPad Safari.
(() => {
  if (!/^(?:www\.)?(?:totehm\.space|higher\.boutique)$/i.test(location.hostname)) return;
  const onSpace = /totehm\.space$/i.test(location.hostname);
  if (/^\/(?:desktop|paper|discover|market|origins|stoner|stoner_terms)(?:\.html)?\/?$/.test(location.pathname)) return;

  const userAgent = navigator.userAgent;
  const iPadDesktop = /Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1;
  const mobile = navigator.userAgentData?.mobile || iPadDesktop ||
    /Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(userAgent);
  const touchOnly = matchMedia('(pointer: coarse) and (any-hover: none) and (max-width: 1180px)').matches;
  if (!mobile && !touchOnly) return;

  document.documentElement.style.background = '#000';
  document.documentElement.style.visibility = 'hidden';
  window.stop();
  const fallback = onSpace && /^\/(?:lisbon-space|new-york|index(?:\.html)?)?\/?$/.test(location.pathname) ? '/materialize' : '/desktop';
  location.replace(/^\/get_higher(?:\.html)?\/?$/.test(location.pathname) ? '/paper' : fallback);
})();
