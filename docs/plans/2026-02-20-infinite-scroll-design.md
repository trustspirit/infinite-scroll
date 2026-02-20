# @tspirit/infinite-scroll Design

## Overview

React IntersectionObserver-based infinite scroll hook + component library. Zero external dependencies (React only as peerDependency). Supports both standalone data fetching and callback mode for integration with external libraries like TanStack Query.

## API Design

### useInfiniteScroll Hook

Two modes determined by provided options:

#### Standalone Mode (fetchFn)

```typescript
interface UseInfiniteScrollOptions<T> {
  fetchFn: (page: number) => Promise<{ data: T[]; hasMore: boolean }>;
  initialPage?: number;        // default: 1
  threshold?: number;          // IntersectionObserver threshold, default: 0
  rootMargin?: string;         // default: '0px 0px 200px 0px'
  enabled?: boolean;           // default: true
}

interface UseInfiniteScrollReturn<T> {
  ref: (node: HTMLElement | null) => void;
  data: T[];
  isLoading: boolean;
  error: Error | null;
  hasMore: boolean;
  reset: () => void;
}
```

#### Callback Mode (onLoadMore)

```typescript
interface UseInfiniteScrollCallbackOptions {
  onLoadMore: () => void;
  hasMore: boolean;
  isLoading?: boolean;
  threshold?: number;
  rootMargin?: string;
  enabled?: boolean;
}

interface UseInfiniteScrollCallbackReturn {
  ref: (node: HTMLElement | null) => void;
}
```

### InfiniteScroll Component

Wraps the hook for convenience:

```tsx
// Standalone
<InfiniteScroll
  fetchFn={fetchItems}
  loader={<Spinner />}
  endMessage={<p>No more items</p>}
  errorMessage={(error) => <p>{error.message}</p>}
>
  {(data) => data.map(item => <Item key={item.id} {...item} />)}
</InfiniteScroll>

// Callback
<InfiniteScroll
  onLoadMore={fetchNextPage}
  hasMore={hasNextPage}
  isLoading={isFetchingNextPage}
  loader={<Spinner />}
>
  {children}
</InfiniteScroll>
```

## Project Structure

```
@tspirit/infinite-scroll/
├── src/
│   ├── useInfiniteScroll.ts
│   ├── InfiniteScroll.tsx
│   ├── types.ts
│   └── index.ts
├── __tests__/
│   ├── useInfiniteScroll.test.ts
│   └── InfiniteScroll.test.tsx
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
├── package.json
└── README.md
```

## Technical Decisions

- **Detection:** IntersectionObserver (no scroll event fallback)
- **Build:** tsup (ESM + CJS dual output, d.ts generation)
- **Test:** Vitest + React Testing Library
- **peerDependencies:** react >= 18
- **Mode detection:** `fetchFn` present = standalone, `onLoadMore` present = callback

## Core Flow

1. Sentinel ref attaches to DOM → create IntersectionObserver
2. Sentinel enters viewport →
   - Standalone: call `fetchFn(nextPage)`, accumulate results in data
   - Callback: call `onLoadMore()`
3. Skip if `isLoading === true` or `hasMore === false`
4. Re-connect observer on sentinel ref change
5. Disconnect observer on cleanup
