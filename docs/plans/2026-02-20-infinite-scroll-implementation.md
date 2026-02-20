# @tspirit/infinite-scroll Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build and publish `@tspirit/infinite-scroll` — a React IntersectionObserver-based infinite scroll hook + component library to npm.

**Architecture:** Single `useInfiniteScroll` hook with two modes (standalone fetchFn / callback onLoadMore) + `<InfiniteScroll>` wrapper component. IntersectionObserver on a sentinel element drives pagination. No external dependencies beyond React.

**Tech Stack:** React 18+, TypeScript, tsup (build), Vitest + React Testing Library (test)

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsup.config.ts`
- Create: `vitest.config.ts`
- Create: `src/index.ts` (empty placeholder)

**Step 1: Initialize package.json**

```bash
cd /Users/young/Documents/Workspace/infinite-scroll
npm init -y
```

Then update `package.json`:

```json
{
  "name": "@tspirit/infinite-scroll",
  "version": "0.1.0",
  "description": "React IntersectionObserver-based infinite scroll hook and component",
  "main": "dist/index.js",
  "module": "dist/index.mjs",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.mjs",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup",
    "test": "vitest run",
    "test:watch": "vitest",
    "prepublishOnly": "npm run build"
  },
  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  },
  "devDependencies": {},
  "keywords": ["react", "infinite-scroll", "intersection-observer", "hook"],
  "license": "MIT",
  "sideEffects": false
}
```

**Step 2: Install dev dependencies**

```bash
npm install --save-dev typescript tsup vitest @testing-library/react @testing-library/jest-dom jsdom react react-dom @types/react @types/react-dom
```

**Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "declaration": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist", "__tests__"]
}
```

**Step 4: Create tsup.config.ts**

```typescript
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  clean: true,
  external: ['react', 'react-dom'],
  sourcemap: true,
});
```

**Step 5: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./__tests__/setup.ts'],
  },
});
```

**Step 6: Create test setup file**

Create `__tests__/setup.ts`:

```typescript
import '@testing-library/jest-dom/vitest';
```

**Step 7: Create empty src/index.ts**

```typescript
// Entry point — exports added as features are implemented
export {};
```

**Step 8: Verify build works**

```bash
npm run build
```

Expected: Build succeeds, `dist/` folder created with `index.js`, `index.mjs`, `index.d.ts`.

**Step 9: Commit**

```bash
git add package.json tsconfig.json tsup.config.ts vitest.config.ts src/index.ts __tests__/setup.ts package-lock.json
git commit -m "chore: scaffold project with tsup, vitest, and TypeScript"
```

---

### Task 2: Types Definition

**Files:**
- Create: `src/types.ts`
- Modify: `src/index.ts`

**Step 1: Create types.ts with all type definitions**

```typescript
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

// --- Discriminated union for the hook ---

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
```

**Step 2: Export types from index.ts**

```typescript
export type {
  UseInfiniteScrollFetchOptions,
  UseInfiniteScrollFetchReturn,
  UseInfiniteScrollCallbackOptions,
  UseInfiniteScrollCallbackReturn,
  UseInfiniteScrollOptions,
  UseInfiniteScrollReturn,
  FetchResult,
  InfiniteScrollFetchProps,
  InfiniteScrollCallbackProps,
  InfiniteScrollProps,
} from './types';
```

**Step 3: Verify build**

```bash
npm run build
```

Expected: Build succeeds, types are emitted in `dist/index.d.ts`.

**Step 4: Commit**

```bash
git add src/types.ts src/index.ts
git commit -m "feat: add TypeScript type definitions for hook and component"
```

---

### Task 3: useInfiniteScroll — Callback Mode (TDD)

**Files:**
- Create: `__tests__/useInfiniteScroll.test.ts`
- Create: `src/useInfiniteScroll.ts`
- Modify: `src/index.ts`

**Step 1: Create IntersectionObserver mock + test file**

Create `__tests__/useInfiniteScroll.test.ts`:

```typescript
import { renderHook, act } from '@testing-library/react';
import { useInfiniteScroll } from '../src/useInfiniteScroll';

// --- IntersectionObserver Mock ---
type ObserverCallback = (entries: IntersectionObserverEntry[]) => void;

let observerCallback: ObserverCallback;
let observerInstance: {
  observe: ReturnType<typeof vi.fn>;
  unobserve: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
};

function simulateIntersection(isIntersecting: boolean) {
  observerCallback([{ isIntersecting } as IntersectionObserverEntry]);
}

beforeEach(() => {
  observerInstance = {
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  };

  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn((callback: ObserverCallback) => {
      observerCallback = callback;
      return observerInstance;
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

// --- Callback Mode Tests ---

describe('useInfiniteScroll - callback mode', () => {
  it('returns a ref callback', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );

    expect(result.current.ref).toBeTypeOf('function');
  });

  it('observes the sentinel element when ref is attached', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    expect(observerInstance.observe).toHaveBeenCalledWith(sentinel);
  });

  it('calls onLoadMore when sentinel intersects', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    act(() => {
      simulateIntersection(true);
    });

    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('does not call onLoadMore when hasMore is false', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: false }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    act(() => {
      simulateIntersection(true);
    });

    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('does not call onLoadMore when isLoading is true', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true, isLoading: true }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    act(() => {
      simulateIntersection(true);
    });

    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('does not call onLoadMore when enabled is false', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true, enabled: false }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    act(() => {
      simulateIntersection(true);
    });

    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('disconnects observer on unmount', () => {
    const onLoadMore = vi.fn();
    const { result, unmount } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    unmount();

    expect(observerInstance.disconnect).toHaveBeenCalled();
  });

  it('reconnects observer when sentinel ref changes', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );

    const sentinel1 = document.createElement('div');
    act(() => {
      result.current.ref(sentinel1);
    });
    expect(observerInstance.observe).toHaveBeenCalledWith(sentinel1);

    const sentinel2 = document.createElement('div');
    act(() => {
      result.current.ref(sentinel2);
    });
    expect(observerInstance.disconnect).toHaveBeenCalled();
    expect(observerInstance.observe).toHaveBeenCalledWith(sentinel2);
  });
});
```

**Step 2: Run tests to verify they fail**

```bash
npx vitest run __tests__/useInfiniteScroll.test.ts
```

Expected: FAIL — `useInfiniteScroll` does not exist.

**Step 3: Implement useInfiniteScroll (callback mode)**

Create `src/useInfiniteScroll.ts`:

```typescript
import { useCallback, useEffect, useRef } from 'react';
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

// Overloads
export function useInfiniteScroll<T>(
  options: UseInfiniteScrollFetchOptions<T>,
): UseInfiniteScrollFetchReturn<T>;
export function useInfiniteScroll(
  options: UseInfiniteScrollCallbackOptions,
): UseInfiniteScrollCallbackReturn;

// Implementation
export function useInfiniteScroll<T>(
  options: UseInfiniteScrollFetchOptions<T> | UseInfiniteScrollCallbackOptions,
): UseInfiniteScrollFetchReturn<T> | UseInfiniteScrollCallbackReturn {
  if (isCallbackMode(options)) {
    return useInfiniteScrollCallback(options);
  }
  // Standalone mode — implemented in Task 4
  throw new Error('Standalone mode not yet implemented');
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
  const sentinelRef = useRef<HTMLElement | null>(null);

  // Keep latest values in refs to avoid re-creating observer on every render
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

  // Cleanup on unmount
  useEffect(() => cleanup, [cleanup]);

  const ref = useCallback(
    (node: HTMLElement | null) => {
      cleanup();
      sentinelRef.current = node;
      if (node) {
        setupObserver(node);
      }
    },
    [cleanup, setupObserver],
  );

  return { ref };
}
```

**Step 4: Export from index.ts**

Add to `src/index.ts`:

```typescript
export { useInfiniteScroll } from './useInfiniteScroll';
```

**Step 5: Run tests to verify they pass**

```bash
npx vitest run __tests__/useInfiniteScroll.test.ts
```

Expected: All 8 callback mode tests PASS.

**Step 6: Commit**

```bash
git add src/useInfiniteScroll.ts src/index.ts __tests__/useInfiniteScroll.test.ts
git commit -m "feat: implement useInfiniteScroll callback mode with tests"
```

---

### Task 4: useInfiniteScroll — Standalone Mode (TDD)

**Files:**
- Modify: `__tests__/useInfiniteScroll.test.ts`
- Modify: `src/useInfiniteScroll.ts`

**Step 1: Add standalone mode tests**

Append to `__tests__/useInfiniteScroll.test.ts`:

```typescript
// --- Standalone Mode Tests ---

describe('useInfiniteScroll - standalone mode', () => {
  it('returns data, isLoading, error, hasMore, reset, and ref', () => {
    const fetchFn = vi.fn().mockResolvedValue({ data: [], hasMore: false });
    const { result } = renderHook(() =>
      useInfiniteScroll({ fetchFn }),
    );

    expect(result.current.ref).toBeTypeOf('function');
    expect(result.current.data).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.hasMore).toBe(true);
    expect(result.current.reset).toBeTypeOf('function');
  });

  it('fetches first page when sentinel intersects', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      data: [{ id: 1 }, { id: 2 }],
      hasMore: true,
    });

    const { result } = renderHook(() =>
      useInfiniteScroll({ fetchFn }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    await act(async () => {
      simulateIntersection(true);
    });

    expect(fetchFn).toHaveBeenCalledWith(1);
    expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.isLoading).toBe(false);
  });

  it('accumulates data across pages', async () => {
    let callCount = 0;
    const fetchFn = vi.fn().mockImplementation((page: number) => {
      callCount++;
      return Promise.resolve({
        data: [{ id: page }],
        hasMore: callCount < 3,
      });
    });

    const { result } = renderHook(() =>
      useInfiniteScroll({ fetchFn }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    // Page 1
    await act(async () => {
      simulateIntersection(true);
    });
    expect(result.current.data).toEqual([{ id: 1 }]);

    // Page 2
    await act(async () => {
      simulateIntersection(true);
    });
    expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]);
    expect(fetchFn).toHaveBeenCalledWith(2);
  });

  it('stops fetching when hasMore is false', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      data: [{ id: 1 }],
      hasMore: false,
    });

    const { result } = renderHook(() =>
      useInfiniteScroll({ fetchFn }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    await act(async () => {
      simulateIntersection(true);
    });

    expect(result.current.hasMore).toBe(false);

    await act(async () => {
      simulateIntersection(true);
    });

    // Should not fetch again
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('sets error on fetch failure', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() =>
      useInfiniteScroll({ fetchFn }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    await act(async () => {
      simulateIntersection(true);
    });

    expect(result.current.error).toEqual(new Error('Network error'));
    expect(result.current.isLoading).toBe(false);
  });

  it('resets state when reset() is called', async () => {
    let callCount = 0;
    const fetchFn = vi.fn().mockImplementation(() => {
      callCount++;
      return Promise.resolve({
        data: [{ id: callCount }],
        hasMore: true,
      });
    });

    const { result } = renderHook(() =>
      useInfiniteScroll({ fetchFn }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    await act(async () => {
      simulateIntersection(true);
    });
    expect(result.current.data).toEqual([{ id: 1 }]);

    act(() => {
      result.current.reset();
    });

    expect(result.current.data).toEqual([]);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('respects initialPage option', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      data: [{ id: 5 }],
      hasMore: true,
    });

    const { result } = renderHook(() =>
      useInfiniteScroll({ fetchFn, initialPage: 5 }),
    );

    const sentinel = document.createElement('div');
    act(() => {
      result.current.ref(sentinel);
    });

    await act(async () => {
      simulateIntersection(true);
    });

    expect(fetchFn).toHaveBeenCalledWith(5);
  });
});
```

**Step 2: Run tests to verify new tests fail**

```bash
npx vitest run __tests__/useInfiniteScroll.test.ts
```

Expected: Standalone mode tests FAIL — `throw new Error('Standalone mode not yet implemented')`.

**Step 3: Implement standalone mode**

Replace the throw in `src/useInfiniteScroll.ts` and add `useInfiniteScrollFetch`:

```typescript
import { useCallback, useEffect, useRef, useState } from 'react';
```

Replace the throw line in the implementation function:

```typescript
// In the implementation function, replace:
//   throw new Error('Standalone mode not yet implemented');
// with:
    return useInfiniteScrollFetch(options);
```

Add `useInfiniteScrollFetch` function:

```typescript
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
```

**Step 4: Run tests to verify they pass**

```bash
npx vitest run __tests__/useInfiniteScroll.test.ts
```

Expected: All tests (callback + standalone) PASS.

**Step 5: Commit**

```bash
git add src/useInfiniteScroll.ts __tests__/useInfiniteScroll.test.ts
git commit -m "feat: implement useInfiniteScroll standalone mode with tests"
```

---

### Task 5: InfiniteScroll Component (TDD)

**Files:**
- Create: `__tests__/InfiniteScroll.test.tsx`
- Create: `src/InfiniteScroll.tsx`
- Modify: `src/index.ts`

**Step 1: Write component tests**

Create `__tests__/InfiniteScroll.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { InfiniteScroll } from '../src/InfiniteScroll';

// --- IntersectionObserver Mock ---
type ObserverCallback = (entries: IntersectionObserverEntry[]) => void;
let observerCallback: ObserverCallback;

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn((callback: ObserverCallback) => {
      observerCallback = callback;
      return {
        observe: vi.fn(),
        unobserve: vi.fn(),
        disconnect: vi.fn(),
      };
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

function simulateIntersection(isIntersecting: boolean) {
  observerCallback([{ isIntersecting } as IntersectionObserverEntry]);
}

describe('InfiniteScroll - callback mode', () => {
  it('renders children', () => {
    render(
      <InfiniteScroll onLoadMore={vi.fn()} hasMore={true}>
        <p>Item 1</p>
      </InfiniteScroll>,
    );

    expect(screen.getByText('Item 1')).toBeInTheDocument();
  });

  it('renders loader when isLoading is true', () => {
    render(
      <InfiniteScroll
        onLoadMore={vi.fn()}
        hasMore={true}
        isLoading={true}
        loader={<p>Loading...</p>}
      >
        <p>Item 1</p>
      </InfiniteScroll>,
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders sentinel div for observer', () => {
    const { container } = render(
      <InfiniteScroll onLoadMore={vi.fn()} hasMore={true}>
        <p>Item 1</p>
      </InfiniteScroll>,
    );

    // Sentinel element should exist
    const sentinel = container.querySelector('[data-testid="infinite-scroll-sentinel"]');
    expect(sentinel).toBeInTheDocument();
  });
});

describe('InfiniteScroll - standalone mode', () => {
  it('renders children with fetched data', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      data: [{ id: 1, name: 'Item 1' }],
      hasMore: false,
    });

    render(
      <InfiniteScroll fetchFn={fetchFn}>
        {(data: { id: number; name: string }[]) =>
          data.map((item) => <p key={item.id}>{item.name}</p>)
        }
      </InfiniteScroll>,
    );

    // Before fetch, no items
    expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
  });

  it('renders endMessage when hasMore is false', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      data: [{ id: 1 }],
      hasMore: false,
    });

    const { container } = render(
      <InfiniteScroll
        fetchFn={fetchFn}
        endMessage={<p>No more items</p>}
      >
        {(data: { id: number }[]) =>
          data.map((item) => <p key={item.id}>Item {item.id}</p>)
        }
      </InfiniteScroll>,
    );

    // Trigger fetch
    simulateIntersection(true);

    // Wait for async update
    await screen.findByText('No more items');
    expect(screen.getByText('No more items')).toBeInTheDocument();
  });
});
```

**Step 2: Run tests to verify they fail**

```bash
npx vitest run __tests__/InfiniteScroll.test.tsx
```

Expected: FAIL — `InfiniteScroll` does not exist.

**Step 3: Implement InfiniteScroll component**

Create `src/InfiniteScroll.tsx`:

```tsx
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
```

**Step 4: Export from index.ts**

Add to `src/index.ts`:

```typescript
export { InfiniteScroll } from './InfiniteScroll';
```

**Step 5: Run tests to verify they pass**

```bash
npx vitest run
```

Expected: All tests PASS (hook + component).

**Step 6: Commit**

```bash
git add src/InfiniteScroll.tsx src/index.ts __tests__/InfiniteScroll.test.tsx
git commit -m "feat: implement InfiniteScroll wrapper component with tests"
```

---

### Task 6: Build Verification & README

**Files:**
- Create: `README.md`

**Step 1: Run full test suite**

```bash
npx vitest run
```

Expected: All tests PASS.

**Step 2: Run build**

```bash
npm run build
```

Expected: `dist/` contains `index.js`, `index.mjs`, `index.d.ts`, `index.d.mts`.

**Step 3: Write README.md**

```markdown
# @tspirit/infinite-scroll

React IntersectionObserver-based infinite scroll hook and component. Zero dependencies.

## Install

```bash
npm install @tspirit/infinite-scroll
```

## Usage

### Hook — Standalone Mode

```tsx
import { useInfiniteScroll } from '@tspirit/infinite-scroll';

function ItemList() {
  const { ref, data, isLoading, error, hasMore } = useInfiniteScroll({
    fetchFn: async (page) => {
      const res = await fetch(`/api/items?page=${page}`);
      const json = await res.json();
      return { data: json.items, hasMore: json.hasMore };
    },
  });

  return (
    <div>
      {data.map((item) => (
        <div key={item.id}>{item.name}</div>
      ))}
      {isLoading && <p>Loading...</p>}
      {error && <p>Error: {error.message}</p>}
      {!hasMore && <p>No more items</p>}
      <div ref={ref} />
    </div>
  );
}
```

### Hook — Callback Mode (with TanStack Query)

```tsx
import { useInfiniteScroll } from '@tspirit/infinite-scroll';
import { useInfiniteQuery } from '@tanstack/react-query';

function ItemList() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({ /* ... */ });

  const { ref } = useInfiniteScroll({
    onLoadMore: () => fetchNextPage(),
    hasMore: hasNextPage ?? false,
    isLoading: isFetchingNextPage,
  });

  return (
    <div>
      {data?.pages.map((page) =>
        page.items.map((item) => <div key={item.id}>{item.name}</div>),
      )}
      <div ref={ref} />
    </div>
  );
}
```

### Component

```tsx
import { InfiniteScroll } from '@tspirit/infinite-scroll';

// Standalone
<InfiniteScroll
  fetchFn={fetchItems}
  loader={<p>Loading...</p>}
  endMessage={<p>No more items</p>}
>
  {(data) => data.map((item) => <div key={item.id}>{item.name}</div>)}
</InfiniteScroll>

// Callback
<InfiniteScroll
  onLoadMore={fetchNextPage}
  hasMore={hasNextPage}
  isLoading={isFetchingNextPage}
  loader={<p>Loading...</p>}
>
  <ItemList />
</InfiniteScroll>
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `fetchFn` | `(page: number) => Promise<{ data: T[]; hasMore: boolean }>` | — | Standalone mode fetch function |
| `onLoadMore` | `() => void` | — | Callback mode load trigger |
| `hasMore` | `boolean` | `true` (standalone) | Whether more items exist |
| `isLoading` | `boolean` | `false` | Prevents duplicate calls when true |
| `initialPage` | `number` | `1` | Starting page (standalone only) |
| `threshold` | `number` | `0` | IntersectionObserver threshold |
| `rootMargin` | `string` | `'0px 0px 200px 0px'` | IntersectionObserver rootMargin |
| `enabled` | `boolean` | `true` | Enable/disable observation |

## License

MIT
```

**Step 4: Commit**

```bash
git add README.md
git commit -m "docs: add README with usage examples"
```

---

### Task 7: npm Publish

**Step 1: Verify npm login**

```bash
npm whoami
```

If not logged in:

```bash
npm login
```

**Step 2: Ensure @tspirit org/scope exists on npm**

If scoped package, check if the org exists. If this is the first publish under `@tspirit`, may need to create the npm organization at https://www.npmjs.com.

**Step 3: Dry run publish**

```bash
npm publish --dry-run
```

Expected: Lists files to be published (`dist/`, `package.json`, `README.md`). No errors.

**Step 4: Publish**

```bash
npm publish --access public
```

Expected: Package published to `https://www.npmjs.com/package/@tspirit/infinite-scroll`.

**Step 5: Verify installation**

```bash
mkdir /tmp/test-infinite-scroll && cd /tmp/test-infinite-scroll && npm init -y && npm install @tspirit/infinite-scroll
```

Expected: Package installs without errors.

**Step 6: Commit publish metadata (if version bumped)**

```bash
git add package.json
git commit -m "chore: publish v0.1.0 to npm"
```
