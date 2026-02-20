import { type ReactElement } from 'react';
import { useInfiniteScroll } from './useInfiniteScroll';
import type {
  InfiniteScrollFetchProps,
  InfiniteScrollCallbackProps,
  InfiniteScrollProps,
} from './types';

function isFetchMode<T>(
  props: InfiniteScrollProps<T>,
): props is InfiniteScrollFetchProps<T> {
  return 'fetchFn' in props && props.fetchFn !== undefined;
}

export function InfiniteScroll<T>(props: InfiniteScrollProps<T>): ReactElement {
  if (isFetchMode(props)) {
    return <InfiniteScrollFetch {...props} />;
  }
  return <InfiniteScrollCallback {...props} />;
}

function InfiniteScrollFetch<T>({
  fetchFn,
  initialPage,
  children,
  loader,
  endMessage,
  errorMessage,
  threshold,
  rootMargin,
  enabled,
}: InfiniteScrollFetchProps<T>): ReactElement {
  const { ref, data, isLoading, error, hasMore } = useInfiniteScroll({
    fetchFn,
    initialPage,
    threshold,
    rootMargin,
    enabled,
  });

  return (
    <div>
      {children(data)}
      {isLoading && loader}
      {error && errorMessage?.(error)}
      {!hasMore && !isLoading && endMessage}
      <div ref={ref} data-testid="infinite-scroll-sentinel" />
    </div>
  );
}

function InfiniteScrollCallback({
  onLoadMore,
  hasMore,
  isLoading,
  children,
  loader,
  threshold,
  rootMargin,
  enabled,
}: InfiniteScrollCallbackProps): ReactElement {
  const { ref } = useInfiniteScroll({
    onLoadMore,
    hasMore,
    isLoading,
    threshold,
    rootMargin,
    enabled,
  });

  return (
    <div>
      {children}
      {isLoading && loader}
      <div ref={ref} data-testid="infinite-scroll-sentinel" />
    </div>
  );
}
