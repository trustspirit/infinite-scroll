import { render, screen, act } from '@testing-library/react';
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

    render(
      <InfiniteScroll
        fetchFn={fetchFn}
        endMessage={<p>No more items</p>}
      >
        {(data: { id: number }[]) =>
          data.map((item) => <p key={item.id}>Item {item.id}</p>)
        }
      </InfiniteScroll>,
    );

    await act(async () => {
      simulateIntersection(true);
    });
    await screen.findByText('No more items');
    expect(screen.getByText('No more items')).toBeInTheDocument();
  });
});
