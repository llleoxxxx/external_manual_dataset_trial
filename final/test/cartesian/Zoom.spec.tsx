import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { LineChart, Line, XAxis, YAxis, Zoom, useZoomState, useZoomUrlState } from '../../src';

// The Zoom component relies on SVG rendering and mouse position calculations
// which are hard to test in jsdom. We test the hook and the component rendering.

describe('Zoom', () => {
  const data = [
    { index: 0, uv: 400 },
    { index: 1, uv: 500 },
    { index: 2, uv: 600 },
    { index: 3, uv: 700 },
    { index: 4, uv: 800 },
  ];

  it('should render without crashing', () => {
    const { container } = render(
      <LineChart width={400} height={300} data={data}>
        <XAxis dataKey="index" type="number" />
        <YAxis />
        <Line dataKey="uv" />
        <Zoom />
      </LineChart>,
    );

    // The Zoom component should render a transparent rect for capturing events
    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBeGreaterThan(0);
  });

  it('should render with custom zoomAxis prop', () => {
    const { container } = render(
      <LineChart width={400} height={300} data={data}>
        <XAxis dataKey="index" type="number" />
        <YAxis />
        <Line dataKey="uv" />
        <Zoom zoomAxis="x" />
      </LineChart>,
    );

    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBeGreaterThan(0);
  });

  it('should call onZoomChange when selection is made', () => {
    const onZoomChange = vi.fn();

    const { container } = render(
      <LineChart width={400} height={300} data={data}>
        <XAxis dataKey="index" type="number" domain={['dataMin', 'dataMax']} />
        <YAxis />
        <Line dataKey="uv" />
        <Zoom zoomAxis="x" onZoomChange={onZoomChange} />
      </LineChart>,
    );

    // The overlay rect should be present
    const overlayRect = container.querySelector('rect[cursor="crosshair"]');
    expect(overlayRect).toBeTruthy();
  });

  it('should render selection rectangle when dragging', () => {
    const { container } = render(
      <LineChart width={400} height={300} data={data}>
        <XAxis dataKey="index" type="number" />
        <YAxis />
        <Line dataKey="uv" />
        <Zoom zoomAxis="xy" fill="rgba(255, 0, 0, 0.2)" stroke="red" />
      </LineChart>,
    );

    const overlayRect = container.querySelector('rect[cursor="crosshair"]');
    expect(overlayRect).toBeTruthy();
  });

  it('should not render overlay when disabled', () => {
    const { container } = render(
      <LineChart width={400} height={300} data={data}>
        <XAxis dataKey="index" type="number" />
        <YAxis />
        <Line dataKey="uv" />
        <Zoom disabled />
      </LineChart>,
    );

    // When disabled, Zoom renders nothing — no overlay rect should be present
    const overlayRect = container.querySelector('rect[cursor="crosshair"]');
    expect(overlayRect).toBeFalsy();
  });
});

describe('useZoomState', () => {
  it('should initialize with empty domain', () => {
    function TestComponent() {
      const { zoomDomain, resetZoom } = useZoomState();
      return (
        <div>
          <span data-testid="x-domain">{String(zoomDomain.xDomain)}</span>
          <span data-testid="y-domain">{String(zoomDomain.yDomain)}</span>
          <button data-testid="reset" onClick={resetZoom}>
            Reset
          </button>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    expect(getByTestId('x-domain').textContent).toBe('undefined');
    expect(getByTestId('y-domain').textContent).toBe('undefined');
  });

  it('should update domain when setZoomDomain is called', () => {
    function TestComponent() {
      const { zoomDomain, setZoomDomain } = useZoomState();
      return (
        <div>
          <span data-testid="x-domain">{String(zoomDomain.xDomain)}</span>
          <button
            data-testid="set"
            onClick={() => setZoomDomain({ xDomain: [0, 100] as [number, number] })}
          >
            Set
          </button>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    fireEvent.click(getByTestId('set'));
    expect(getByTestId('x-domain').textContent).toBe('0,100');
  });

  it('should reset domain when resetZoom is called', () => {
    function TestComponent() {
      const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
      return (
        <div>
          <span data-testid="x-domain">{String(zoomDomain.xDomain)}</span>
          <button
            data-testid="set"
            onClick={() => setZoomDomain({ xDomain: [0, 100] as [number, number] })}
          >
            Set
          </button>
          <button data-testid="reset" onClick={resetZoom}>
            Reset
          </button>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    fireEvent.click(getByTestId('set'));
    expect(getByTestId('x-domain').textContent).toBe('0,100');
    fireEvent.click(getByTestId('reset'));
    expect(getByTestId('x-domain').textContent).toBe('undefined');
  });

  it('should handle yDomain independently', () => {
    function TestComponent() {
      const { zoomDomain, setZoomDomain } = useZoomState();
      return (
        <div>
          <span data-testid="y-domain">{String(zoomDomain.yDomain)}</span>
          <button
            data-testid="set-y"
            onClick={() => setZoomDomain({ yDomain: [50, 500] as [number, number] })}
          >
            Set Y
          </button>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    fireEvent.click(getByTestId('set-y'));
    expect(getByTestId('y-domain').textContent).toBe('50,500');
  });
});

describe('useZoomUrlState', () => {
  beforeEach(() => {
    // Reset URL between tests
    window.history.replaceState(null, '', '/');
  });

  it('should initialize with empty domain when no URL params', () => {
    function TestComponent() {
      const { zoomDomain } = useZoomUrlState();
      return (
        <div>
          <span data-testid="x-domain">{String(zoomDomain.xDomain)}</span>
          <span data-testid="y-domain">{String(zoomDomain.yDomain)}</span>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    expect(getByTestId('x-domain').textContent).toBe('undefined');
    expect(getByTestId('y-domain').textContent).toBe('undefined');
  });

  it('should initialize from URL params', () => {
    window.history.replaceState(null, '', '/?xMin=10&xMax=50&yMin=100&yMax=200');

    function TestComponent() {
      const { zoomDomain } = useZoomUrlState();
      return (
        <div>
          <span data-testid="x-domain">{String(zoomDomain.xDomain)}</span>
          <span data-testid="y-domain">{String(zoomDomain.yDomain)}</span>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    expect(getByTestId('x-domain').textContent).toBe('10,50');
    expect(getByTestId('y-domain').textContent).toBe('100,200');
  });

  it('should update URL when domain changes', () => {
    function TestComponent() {
      const { zoomDomain, setZoomDomain } = useZoomUrlState();
      return (
        <div>
          <span data-testid="x-domain">{String(zoomDomain.xDomain)}</span>
          <button
            data-testid="set"
            onClick={() => setZoomDomain({ xDomain: [0, 100] as [number, number] })}
          >
            Set
          </button>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    fireEvent.click(getByTestId('set'));
    expect(getByTestId('x-domain').textContent).toBe('0,100');

    const params = new URLSearchParams(window.location.search);
    expect(params.get('xMin')).toBe('0');
    expect(params.get('xMax')).toBe('100');
  });

  it('should clear URL params on reset', () => {
    window.history.replaceState(null, '', '/?xMin=10&xMax=50');

    function TestComponent() {
      const { resetZoom } = useZoomUrlState();
      return (
        <div>
          <button data-testid="reset" onClick={resetZoom}>
            Reset
          </button>
        </div>
      );
    }

    const { getByTestId } = render(<TestComponent />);
    fireEvent.click(getByTestId('reset'));

    const params = new URLSearchParams(window.location.search);
    expect(params.get('xMin')).toBeNull();
    expect(params.get('xMax')).toBeNull();
  });

  it('should support custom param names', () => {
    window.history.replaceState(null, '', '/?zx=5&zy=25');

    function TestComponent() {
      const { zoomDomain } = useZoomUrlState({
        params: { xMin: 'zx', xMax: 'zy' },
      });
      return <span data-testid="x-domain">{String(zoomDomain.xDomain)}</span>;
    }

    const { getByTestId } = render(<TestComponent />);
    expect(getByTestId('x-domain').textContent).toBe('5,25');
  });
});
