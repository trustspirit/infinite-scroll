import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  UseInfiniteScrollCallbackOptions,
  UseInfiniteScrollCallbackReturn,
  UseInfiniteScrollFetchOptions,
  UseInfiniteScrollFetchReturn,
} from './types';

function isCallbackMode(
  options: UseInfiniteScrollFetchOptions<any> | UseInfiniteScrollCallbackOptions,
): options is UseInfiniteScrollCallbackOptions {
  return 'onLoadMore' in options && options.onLoadMore !== undefined;
}

export function useInfiniteScroll<T>(
  options: UseInfiniteScrollFetchOptions<T>,
): UseInfiniteScrollFetchReturn<T>;
export function useInfiniteScroll(
  options: UseInfiniteScrollCallbackOptions,
): UseInfiniteScrollCallbackReturn;
export function useInfiniteScroll<T>(
  options: UseInfiniteScrollFetchOptions<T> | UseInfiniteScrollCallbackOptions,
): UseInfiniteScrollFetchReturn<T> | UseInfiniteScrollCallbackReturn {
  const mode = isCallbackMode(options) ? 'callback' : 'fetch';
  const modeRef = useRef(mode);

  if (mode !== modeRef.current) {
    throw new Error(
      `useInfiniteScroll: cannot switch from "${modeRef.current}" mode to "${mode}" mode between renders. ` +
        'The mode (fetchFn vs onLoadMore) must remain the same for the lifetime of the component.',
    );
  }

  if (isCallbackMode(options)) {
    return useInfiniteScrollCallback(options);
  }
  return useInfiniteScrollFetch(options);
}

function useInfiniteScrollCallback(
  options: UseInfiniteScrollCallbackOptions,
): UseInfiniteScrollCallbackReturn {
  const {
    onLoadMore,
    hasMore,
    isLoading = false,
    threshold = 0,
    rootMargin = '0px 0px 200px 0px',
    enabled = true,
  } = options;

  const observerRef = useRef<IntersectionObserver | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const hasMoreRef = useRef(hasMore);
  const isLoadingRef = useRef(isLoading);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
    hasMoreRef.current = hasMore;
    isLoadingRef.current = isLoading;
    enabledRef.current = enabled;
  });

  const setupObserver = useCallback(
    (node: HTMLElement) => {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (
            entry.isIntersecting &&
            hasMoreRef.current &&
            !isLoadingRef.current &&
            enabledRef.current
          ) {
            onLoadMoreRef.current();
          }
        },
        { threshold, rootMargin },
      );
      observerRef.current.observe(node);
    },
    [threshold, rootMargin],
  );

  const cleanup = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const ref = useCallback(
    (node: HTMLElement | null) => {
      cleanup();
      if (node) {
        setupObserver(node);
      }
    },
    [cleanup, setupObserver],
  );

  return { ref };
}

function useInfiniteScrollFetch<T>(
  options: UseInfiniteScrollFetchOptions<T>,
): UseInfiniteScrollFetchReturn<T> {
  const {
    fetchFn,
    initialPage = 1,
    threshold = 0,
    rootMargin = '0px 0px 200px 0px',
    enabled = true,
  } = options;

  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const pageRef = useRef(initialPage);
  const isLoadingRef = useRef(false);
  const hasMoreRef = useRef(true);

  const fetchFnRef = useRef(fetchFn);
  useEffect(() => {
    fetchFnRef.current = fetchFn;
  });

  const loadMore = useCallback(async () => {
    if (isLoadingRef.current || !hasMoreRef.current) return;

    isLoadingRef.current = true;
    setIsLoading(true);

    try {
      const result = await fetchFnRef.current(pageRef.current);
      setData((prev) => [...prev, ...result.data]);
      setHasMore(result.hasMore);
      hasMoreRef.current = result.hasMore;
      pageRef.current += 1;
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData([]);
    setIsLoading(false);
    setError(null);
    setHasMore(true);
    hasMoreRef.current = true;
    pageRef.current = initialPage;
  }, [initialPage]);

  const { ref: callbackRef } = useInfiniteScrollCallback({
    onLoadMore: loadMore,
    hasMore,
    isLoading,
    threshold,
    rootMargin,
    enabled,
  });

  return { ref: callbackRef, data, isLoading, error, hasMore, reset };
}
