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
    act(() => { result.current.ref(sentinel); });
    expect(observerInstance.observe).toHaveBeenCalledWith(sentinel);
  });

  it('calls onLoadMore when sentinel intersects', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );
    const sentinel = document.createElement('div');
    act(() => { result.current.ref(sentinel); });
    act(() => { simulateIntersection(true); });
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('does not call onLoadMore when hasMore is false', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: false }),
    );
    const sentinel = document.createElement('div');
    act(() => { result.current.ref(sentinel); });
    act(() => { simulateIntersection(true); });
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('does not call onLoadMore when isLoading is true', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true, isLoading: true }),
    );
    const sentinel = document.createElement('div');
    act(() => { result.current.ref(sentinel); });
    act(() => { simulateIntersection(true); });
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('does not call onLoadMore when enabled is false', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true, enabled: false }),
    );
    const sentinel = document.createElement('div');
    act(() => { result.current.ref(sentinel); });
    act(() => { simulateIntersection(true); });
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('disconnects observer on unmount', () => {
    const onLoadMore = vi.fn();
    const { result, unmount } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );
    const sentinel = document.createElement('div');
    act(() => { result.current.ref(sentinel); });
    unmount();
    expect(observerInstance.disconnect).toHaveBeenCalled();
  });

  it('reconnects observer when sentinel ref changes', () => {
    const onLoadMore = vi.fn();
    const { result } = renderHook(() =>
      useInfiniteScroll({ onLoadMore, hasMore: true }),
    );
    const sentinel1 = document.createElement('div');
    act(() => { result.current.ref(sentinel1); });
    expect(observerInstance.observe).toHaveBeenCalledWith(sentinel1);

    const sentinel2 = document.createElement('div');
    act(() => { result.current.ref(sentinel2); });
    expect(observerInstance.disconnect).toHaveBeenCalled();
    expect(observerInstance.observe).toHaveBeenCalledWith(sentinel2);
  });
});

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
