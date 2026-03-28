/**
 * Thin wrapper around GA4 gtag for custom event tracking.
 * Falls back silently if gtag is not loaded.
 */

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }
}
