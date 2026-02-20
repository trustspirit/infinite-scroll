import { type ReactNode } from 'react';

// --- Shared ---

interface SharedOptions {
  /** IntersectionObserver threshold (0-1). Default: 0 */
  threshold?: number;
  /** IntersectionObserver rootMargin. Default: '0px 0px 200px 0px' */
  rootMargin?: string;
  /** Enable/disable observation. Default: true */
  enabled?: boolean;
}

// --- Hook: Standalone Mode ---

export interface FetchResult<T> {
  data: T[];
  hasMore: boolean;
}

export interface UseInfiniteScrollFetchOptions<T> extends SharedOptions {
  /** Fetch function called with page number. Must return { data, hasMore }. */
  fetchFn: (page: number) => Promise<FetchResult<T>>;
  /** Starting page number. Default: 1 */
  initialPage?: number;
  onLoadMore?: never;
}

export interface UseInfiniteScrollFetchReturn<T> {
  /** Ref callback to attach to the sentinel element */
  ref: (node: HTMLElement | null) => void;
  /** Accumulated data from all fetched pages */
  data: T[];
  /** Whether a fetch is in progress */
  isLoading: boolean;
  /** Error from the last fetch attempt */
  error: Error | null;
  /** Whether more pages are available */
  hasMore: boolean;
  /** Reset to initial state and refetch from first page */
  reset: () => void;
}

// --- Hook: Callback Mode ---

export interface UseInfiniteScrollCallbackOptions extends SharedOptions {
  /** Callback invoked when sentinel enters viewport */
  onLoadMore: () => void;
  /** Whether more items are available */
  hasMore: boolean;
  /** Whether a load is in progress (prevents duplicate calls) */
  isLoading?: boolean;
  fetchFn?: never;
}

export interface UseInfiniteScrollCallbackReturn {
  /** Ref callback to attach to the sentinel element */
  ref: (node: HTMLElement | null) => void;
}

// --- Discriminated union ---

export type UseInfiniteScrollOptions<T> =
  | UseInfiniteScrollFetchOptions<T>
  | UseInfiniteScrollCallbackOptions;

export type UseInfiniteScrollReturn<T> =
  | UseInfiniteScrollFetchReturn<T>
  | UseInfiniteScrollCallbackReturn;

// --- Component Props ---

export interface InfiniteScrollFetchProps<T> {
  fetchFn: (page: number) => Promise<FetchResult<T>>;
  initialPage?: number;
  children: (data: T[]) => ReactNode;
  loader?: ReactNode;
  endMessage?: ReactNode;
  errorMessage?: (error: Error) => ReactNode;
  threshold?: number;
  rootMargin?: string;
  enabled?: boolean;
  onLoadMore?: never;
}

export interface InfiniteScrollCallbackProps {
  onLoadMore: () => void;
  hasMore: boolean;
  isLoading?: boolean;
  children: ReactNode;
  loader?: ReactNode;
  threshold?: number;
  rootMargin?: string;
  enabled?: boolean;
  fetchFn?: never;
}

export type InfiniteScrollProps<T> =
  | InfiniteScrollFetchProps<T>
  | InfiniteScrollCallbackProps;
