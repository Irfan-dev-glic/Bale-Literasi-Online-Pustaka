'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export const ROUTE_PROGRESS_START_EVENT = 'lapak-baca:route-progress-start';

export function startRouteProgress() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ROUTE_PROGRESS_START_EVENT));
  }
}

const LOADING_SELECTOR = '[data-route-loading="true"]';

function hasActiveLoadingFallback(): boolean {
  return typeof document !== 'undefined' && Boolean(document.querySelector(LOADING_SELECTOR));
}

export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ''}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const isLoadingRef = useRef(false);
  const prevRouteKeyRef = useRef(routeKey);
  const trickleTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
  }, []);

  const complete = useCallback(() => {
    if (!isLoadingRef.current) return;
    isLoadingRef.current = false;
    clearTimers();
    setVisible(true);
    setProgress(100);

    finishTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      hideTimerRef.current = window.setTimeout(() => {
        setProgress(0);
      }, 240);
    }, 140);
  }, [clearTimers]);

  const watchLoadingFallbackUntilDone = useCallback(() => {
    if (!hasActiveLoadingFallback()) {
      complete();
      return;
    }

    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    const observer = new MutationObserver(() => {
      if (!hasActiveLoadingFallback()) {
        complete();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
    observerRef.current = observer;
  }, [complete]);

  const start = useCallback(() => {
    clearTimers();
    isLoadingRef.current = true;
    setVisible(true);
    setProgress((current) => (current > 10 && current < 85 ? current : 12));

    // Bergerak halus mendekati 90% dan tidak pernah mencapai 100% sebelum halaman selesai dimuat.
    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const remaining = 90 - prev;
        const step = Math.max(0.6, remaining * 0.14);
        return Math.min(90, prev + step);
      });
    }, 120);

    safetyTimerRef.current = window.setTimeout(() => {
      complete();
    }, 15000);
  }, [clearTimers, complete]);

  useEffect(() => {
    const rafId = hasActiveLoadingFallback()
      ? window.requestAnimationFrame(() => {
          start();
          watchLoadingFallbackUntilDone();
        })
      : null;

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      clearTimers();
    };
  }, [clearTimers, start, watchLoadingFallbackUntilDone]);

  useEffect(() => {
    if (prevRouteKeyRef.current === routeKey) return;
    prevRouteKeyRef.current = routeKey;

    // Beri satu frame agar loading.tsx (jika ada) sempat ter-mount sebelum dicek.
    const rafId = window.requestAnimationFrame(() => {
      if (!isLoadingRef.current) {
        if (hasActiveLoadingFallback()) {
          start();
          watchLoadingFallbackUntilDone();
        }
        return;
      }
      watchLoadingFallbackUntilDone();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [routeKey, start, watchLoadingFallbackUntilDone]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest('a[href]');
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;

      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#')) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.getAttribute('href') ?? '', window.location.href);
      } catch {
        return;
      }

      if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') return;
      if (nextUrl.origin !== window.location.origin) return;
      if (nextUrl.pathname.startsWith('/api/')) return;

      const currentKey = `${window.location.pathname}${window.location.search}`;
      const nextKey = `${nextUrl.pathname}${nextUrl.search}`;
      if (currentKey === nextKey) return;

      start();
    };

    const handleSubmit = (event: SubmitEvent) => {
      if (event.defaultPrevented) return;
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.method && form.method.toLowerCase() !== 'get') return;

      const actionAttr = form.getAttribute('action');
      if (!actionAttr) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(actionAttr, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;

      const formData = new FormData(form);
      formData.forEach((value, key) => {
        if (typeof value === 'string' && value.length > 0) {
          nextUrl.searchParams.set(key, value);
        } else {
          nextUrl.searchParams.delete(key);
        }
      });

      const currentKey = `${window.location.pathname}${window.location.search}`;
      const nextKey = `${nextUrl.pathname}${nextUrl.search}`;
      if (currentKey === nextKey) return;

      start();
    };

    const handlePopState = () => {
      start();
    };

    const handleCustomStart = () => {
      start();
    };

    document.addEventListener('click', handleClick, true);
    document.addEventListener('submit', handleSubmit, true);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener(ROUTE_PROGRESS_START_EVENT, handleCustomStart);

    return () => {
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('submit', handleSubmit, true);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener(ROUTE_PROGRESS_START_EVENT, handleCustomStart);
    };
  }, [start]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] transition-opacity duration-200 motion-reduce:transition-none ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        className="h-full w-full origin-left bg-[#0D47A1] transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
