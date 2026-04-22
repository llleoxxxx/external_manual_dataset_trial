import * as React from 'react';
import { useCallback, useRef, useState } from 'react';
import { Layer } from '../container/Layer';
import { useOffset, usePlotArea, useXAxisInverseScale, useYAxisInverseScale } from '../hooks';
import { AxisId, defaultAxisId } from '../state/cartesianAxisSlice';
import { NumberDomain } from '../util/types';

/**
 * Zoom axis mode - which axes to zoom.
 */
export type ZoomAxis = 'x' | 'y' | 'xy';

/**
 * Zoom domain state for both axes.
 */
export type ZoomDomain = {
  xDomain?: NumberDomain;
  yDomain?: NumberDomain;
};

interface ZoomProps {
  /**
   * Which axes the zoom applies to.
   *
   * - `'x'`: only zoom the x-axis
   * - `'y'`: only zoom the y-axis
   * - `'xy'`: zoom both axes simultaneously
   *
   * @defaultValue 'xy'
   */
  zoomAxis?: ZoomAxis;
  /**
   * The x-axis id that this Zoom controls.
   *
   * @defaultValue 0
   */
  xAxisId?: AxisId;
  /**
   * The y-axis id that this Zoom controls.
   *
   * @defaultValue 0
   */
  yAxisId?: AxisId;
  /**
   * Current x-axis domain. Use this to make the zoom controlled.
   * If not provided, the zoom manages its own domain state.
   */
  xDomain?: NumberDomain;
  /**
   * Current y-axis domain. Use this to make the zoom controlled.
   * If not provided, the zoom manages its own domain state.
   */
  yDomain?: NumberDomain;
  /**
   * Called when the zoom domain changes (after a selection is made).
   */
  onZoomChange?: (domain: ZoomDomain) => void;
  /**
   * Fill color of the selection rectangle.
   *
   * @defaultValue 'rgba(0, 100, 200, 0.15)'
   */
  fill?: string;
  /**
   * Fill opacity of the selection rectangle (0 to 1).
   *
   * @defaultValue 1
   */
  fillOpacity?: number;
  /**
   * Stroke color of the selection rectangle.
   *
   * @defaultValue 'rgba(0, 100, 200, 0.5)'
   */
  stroke?: string;
  /**
   * Stroke opacity of the selection rectangle (0 to 1).
   *
   * @defaultValue 1
   */
  strokeOpacity?: number;
  /**
   * Stroke width of the selection rectangle.
   *
   * @defaultValue 1
   */
  strokeWidth?: number;
  /**
   * Dash pattern of the selection rectangle stroke.
   * Accepts a comma- or space-separated list of lengths, e.g. `'5 3'` or `'8,4,2,4'`.
   *
   * @defaultValue none (solid line)
   */
  strokeDasharray?: string;
  /**
   * Minimum width/height of the selection rectangle in pixels to trigger a zoom.
   * Prevents accidental zoom on simple clicks.
   *
   * @defaultValue 5
   */
  minSelectionSize?: number;
  /**
   * When `true`, the zoom interaction is disabled. The overlay will not be rendered
   * and mouse events will pass through to elements below.
   *
   * Useful for temporarily disabling zoom (e.g. in a "pan mode") or
   * conditionally enabling zoom based on external state.
   *
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * Custom CSS styles applied to the selection rectangle.
   * Overrides individual style props (`fill`, `stroke`, `strokeWidth`)
   * when both are specified.
   *
   * @example
   * ```tsx
   * <Zoom selectionStyle={{ fill: 'rgba(255,0,0,0.2)', strokeDasharray: '5 3' }} />
   * ```
   */
  selectionStyle?: React.CSSProperties;
  /**
   * Additional SVG attributes applied to the selection rectangle `<rect>` element.
   * Useful for properties not covered by individual props, such as `rx`, `ry`,
   * `strokeDasharray`, `filter`, `opacity`, etc.
   *
   * Note: `x`, `y`, `width`, `height`, and `pointerEvents` are managed internally
   * and cannot be overridden.
   *
   * @example
   * ```tsx
   * <Zoom selectionProps={{ rx: 4, strokeDasharray: '5 3', filter: 'url(#blur)' }} />
   * ```
   */
  selectionProps?: Omit<React.SVGProps<SVGRectElement>, 'x' | 'y' | 'width' | 'height' | 'pointerEvents'>;
  className?: string;
}

type SelectionRect = {
  x: number;
  y: number;
  width: number;
  height: number;
} | null;

export type Props = ZoomProps;

const defaultZoomProps = {
  zoomAxis: 'xy' as ZoomAxis,
  xAxisId: defaultAxisId,
  yAxisId: defaultAxisId,
  fill: 'rgba(0, 100, 200, 0.15)',
  fillOpacity: 1,
  stroke: 'rgba(0, 100, 200, 0.5)',
  strokeOpacity: 1,
  strokeWidth: 1,
  strokeDasharray: '',
  minSelectionSize: 5,
  disabled: false,
};

/**
 * Renders a zoom interaction layer on top of the chart.
 * Users can drag a rectangle on the chart area to zoom into that region.
 * The zoom domain is communicated back through `onZoomChange`.
 *
 * @example
 * ```tsx
 * <LineChart data={data}>
 *   <XAxis domain={zoomDomain.xDomain} allowDataOverflow />
 *   <YAxis domain={zoomDomain.yDomain} allowDataOverflow />
 *   <Line dataKey="uv" />
 *   <Zoom
 *     zoomAxis="x"
 *     onZoomChange={setZoomDomain}
 *   />
 * </LineChart>
 * ```
 *
 * @consumes CartesianChartContext
 */
export function Zoom(outsideProps: Props) {
  const props = { ...defaultZoomProps, ...outsideProps };
  const {
    zoomAxis,
    xAxisId,
    yAxisId,
    xDomain: xDomainProp,
    yDomain: yDomainProp,
    onZoomChange,
    fill,
    fillOpacity,
    stroke,
    strokeOpacity,
    strokeWidth,
    strokeDasharray,
    minSelectionSize,
    disabled,
    selectionStyle,
    selectionProps,
    className,
  } = props;

  const offset = useOffset();
  const plotArea = usePlotArea();
  const xInverseScale = useXAxisInverseScale(xAxisId);
  const yInverseScale = useYAxisInverseScale(yAxisId);

  // Selection rectangle state
  const [selectionRect, setSelectionRect] = useState<SelectionRect>(null);
  const isDragging = useRef(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  // Stable refs for callbacks used in event listeners
  const plotAreaRef = useRef(plotArea);
  plotAreaRef.current = plotArea;
  const offsetRef = useRef(offset);
  offsetRef.current = offset;
  const xInverseScaleRef = useRef(xInverseScale);
  xInverseScaleRef.current = xInverseScale;
  const yInverseScaleRef = useRef(yInverseScale);
  yInverseScaleRef.current = yInverseScale;
  const zoomAxisRef = useRef(zoomAxis);
  zoomAxisRef.current = zoomAxis;
  const minSelectionSizeRef = useRef(minSelectionSize);
  minSelectionSizeRef.current = minSelectionSize;
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;

  const getMousePosition = useCallback(
    (e: React.MouseEvent | MouseEvent): { x: number; y: number } | null => {
      const currentPlotArea = plotAreaRef.current;
      if (!currentPlotArea) return null;
      // Get the SVG element position
      const svgElement = (e.target as Element)?.closest('svg');
      if (!svgElement) return null;

      const svgRect = svgElement.getBoundingClientRect();
      const mouseX = e.clientX - svgRect.left;
      const mouseY = e.clientY - svgRect.top;

      // Convert to plot-area-relative coordinates (0,0 = top-left of plot area)
      return {
        x: mouseX - currentPlotArea.x,
        y: mouseY - currentPlotArea.y,
      };
    },
    [],
  );

  const clampToPlotArea = useCallback((pos: { x: number; y: number }): { x: number; y: number } => {
    const currentPlotArea = plotAreaRef.current;
    if (!currentPlotArea) return pos;
    return {
      x: Math.max(0, Math.min(pos.x, currentPlotArea.width)),
      y: Math.max(0, Math.min(pos.y, currentPlotArea.height)),
    };
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      // Only respond to left mouse button
      if (e.button !== 0) return;
      const pos = getMousePosition(e);
      if (!pos) return;

      const clamped = clampToPlotArea(pos);
      isDragging.current = true;
      dragStart.current = clamped;
      setSelectionRect({
        x: clamped.x,
        y: clamped.y,
        width: 0,
        height: 0,
      });
      e.preventDefault();
      e.stopPropagation();
    },
    [getMousePosition, clampToPlotArea],
  );

  // We use a single stable ref-based handler for global mouse events
  // so we only add/remove them once per drag cycle
  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !dragStart.current) return;
      const currentPlotArea = plotAreaRef.current;
      if (!currentPlotArea) return;

      const pos = getMousePosition(e);
      if (!pos) return;

      const clamped = clampToPlotArea(pos);
      const start = dragStart.current;
      const currentZoomAxis = zoomAxisRef.current;

      // Determine the selection rect based on zoom axis
      const rectX = currentZoomAxis === 'y' ? 0 : Math.min(start.x, clamped.x);
      const rectY = currentZoomAxis === 'x' ? 0 : Math.min(start.y, clamped.y);
      const rectWidth = currentZoomAxis === 'y' ? currentPlotArea.width : Math.abs(clamped.x - start.x);
      const rectHeight = currentZoomAxis === 'x' ? currentPlotArea.height : Math.abs(clamped.y - start.y);

      setSelectionRect({ x: rectX, y: rectY, width: rectWidth, height: rectHeight });
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (!isDragging.current || !dragStart.current) return;
      isDragging.current = false;

      const currentPlotArea = plotAreaRef.current;
      const currentZoomAxis = zoomAxisRef.current;
      const currentMinSelectionSize = minSelectionSizeRef.current;
      const currentXInverseScale = xInverseScaleRef.current;
      const currentYInverseScale = yInverseScaleRef.current;
      const currentOnZoomChange = onZoomChangeRef.current;

      const pos = getMousePosition(e);
      if (!pos || !currentPlotArea) {
        setSelectionRect(null);
        dragStart.current = null;
        return;
      }

      const clamped = clampToPlotArea(pos);
      const start = dragStart.current;

      // Check minimum selection size
      const deltaX = Math.abs(clamped.x - start.x);
      const deltaY = Math.abs(clamped.y - start.y);
      const isXZoom = currentZoomAxis === 'x' || currentZoomAxis === 'xy';
      const isYZoom = currentZoomAxis === 'y' || currentZoomAxis === 'xy';

      if (
        (isXZoom && deltaX < currentMinSelectionSize) ||
        (isYZoom && deltaY < currentMinSelectionSize) ||
        (!isXZoom && !isYZoom)
      ) {
        setSelectionRect(null);
        dragStart.current = null;
        return;
      }

      // Convert pixel coordinates to data domain values
      const newDomain: ZoomDomain = {};

      if (isXZoom && currentXInverseScale) {
        // The inverse scale expects pixel coordinates relative to the SVG root
        const pixelStartX = currentPlotArea.x + Math.min(start.x, clamped.x);
        const pixelEndX = currentPlotArea.x + Math.max(start.x, clamped.x);
        const dataStartX = currentXInverseScale(pixelStartX);
        const dataEndX = currentXInverseScale(pixelEndX);

        if (dataStartX !== undefined && dataEndX !== undefined) {
          const minVal = Number(dataStartX);
          const maxVal = Number(dataEndX);
          if (!Number.isNaN(minVal) && !Number.isNaN(maxVal)) {
            newDomain.xDomain = [Math.min(minVal, maxVal), Math.max(minVal, maxVal)] as NumberDomain;
          }
        }
      }

      if (isYZoom && currentYInverseScale) {
        // The inverse scale expects pixel coordinates relative to the SVG root
        const pixelStartY = currentPlotArea.y + Math.min(start.y, clamped.y);
        const pixelEndY = currentPlotArea.y + Math.max(start.y, clamped.y);
        const dataStartY = currentYInverseScale(pixelStartY);
        const dataEndY = currentYInverseScale(pixelEndY);

        if (dataStartY !== undefined && dataEndY !== undefined) {
          const minVal = Number(dataStartY);
          const maxVal = Number(dataEndY);
          if (!Number.isNaN(minVal) && !Number.isNaN(maxVal)) {
            newDomain.yDomain = [Math.min(minVal, maxVal), Math.max(minVal, maxVal)] as NumberDomain;
          }
        }
      }

      currentOnZoomChange?.(newDomain);
      setSelectionRect(null);
      dragStart.current = null;
    };

    // Always register global listeners; they check isDragging internally
    window.addEventListener('mousemove', handleMouseMove, true);
    window.addEventListener('mouseup', handleMouseUp, true);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove, true);
      window.removeEventListener('mouseup', handleMouseUp, true);
    };
  }, [getMousePosition, clampToPlotArea]);

  // Reset selection on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDragging.current) {
        isDragging.current = false;
        dragStart.current = null;
        setSelectionRect(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!offset || !plotArea) {
    return null;
  }

  if (disabled) {
    return null;
  }

  return (
    <Layer className={className} transform={`translate(${offset.left}, ${offset.top})`}>
      {/* Invisible overlay to capture mouse events */}
      <rect
        x={0}
        y={0}
        width={plotArea.width}
        height={plotArea.height}
        fill="transparent"
        cursor="crosshair"
        onMouseDown={handleMouseDown}
        style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
      />
      {/* Selection rectangle */}
      {selectionRect && selectionRect.width > 0 && selectionRect.height > 0 && (
        <rect
          x={selectionRect.x}
          y={selectionRect.y}
          width={selectionRect.width}
          height={selectionRect.height}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
          strokeDasharray={strokeDasharray || undefined}
          pointerEvents="none"
          style={selectionStyle}
          {...selectionProps}
        />
      )}
    </Layer>
  );
}

Zoom.displayName = 'Zoom';

/**
 * A hook that provides zoom state management for use with the Zoom component.
 * Returns the current zoom domain and a reset function.
 *
 * @example
 * ```tsx
 * const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
 *
 * <LineChart data={data}>
 *   <XAxis domain={zoomDomain.xDomain} allowDataOverflow />
 *   <YAxis domain={zoomDomain.yDomain} allowDataOverflow />
 *   <Line dataKey="uv" />
 *   <Zoom onZoomChange={setZoomDomain} />
 *   <button onClick={resetZoom}>Reset Zoom</button>
 * </LineChart>
 * ```
 */
export function useZoomState() {
  const [zoomDomain, setZoomDomainState] = React.useState<ZoomDomain>({});

  const setZoomDomain = React.useCallback((domain: ZoomDomain) => {
    setZoomDomainState(domain);
  }, []);

  const resetZoom = React.useCallback(() => {
    setZoomDomainState({});
  }, []);

  return {
    zoomDomain,
    setZoomDomain,
    resetZoom,
  };
}

/**
 * Options for the `useZoomUrlState` hook.
 */
type ZoomUrlStateOptions = {
  /**
   * URL search parameter names for the zoom domain values.
   * Defaults to `{ xMin: 'xMin', xMax: 'xMax', yMin: 'yMin', yMax: 'yMax' }`.
   */
  params?: {
    xMin?: string;
    xMax?: string;
    yMin?: string;
    yMax?: string;
  };
};

const defaultUrlParams = {
  xMin: 'xMin',
  xMax: 'xMax',
  yMin: 'yMin',
  yMax: 'yMax',
};

/**
 * A hook that provides zoom state management with URL persistence.
 * The zoom domain is synced to the browser URL search params,
 * so refreshing the page or sharing the URL restores the zoom state.
 *
 * @example
 * ```tsx
 * const { zoomDomain, setZoomDomain, resetZoom } = useZoomUrlState();
 *
 * <LineChart data={data}>
 *   <XAxis domain={zoomDomain.xDomain} allowDataOverflow />
 *   <YAxis domain={zoomDomain.yDomain} allowDataOverflow />
 *   <Line dataKey="uv" />
 *   <Zoom onZoomChange={setZoomDomain} />
 *   <button onClick={resetZoom}>Reset Zoom</button>
 * </LineChart>
 * ```
 */
export function useZoomUrlState(options?: ZoomUrlStateOptions) {
  const paramNames = { ...defaultUrlParams, ...options?.params };

  const readDomainFromUrl = React.useCallback((): ZoomDomain => {
    if (typeof window === 'undefined') return {};
    const params = new URLSearchParams(window.location.search);
    const xMin = params.get(paramNames.xMin);
    const xMax = params.get(paramNames.xMax);
    const yMin = params.get(paramNames.yMin);
    const yMax = params.get(paramNames.yMax);

    const domain: ZoomDomain = {};
    if (xMin !== null && xMax !== null) {
      const min = Number(xMin);
      const max = Number(xMax);
      if (!Number.isNaN(min) && !Number.isNaN(max)) {
        domain.xDomain = [Math.min(min, max), Math.max(min, max)] as NumberDomain;
      }
    }
    if (yMin !== null && yMax !== null) {
      const min = Number(yMin);
      const max = Number(yMax);
      if (!Number.isNaN(min) && !Number.isNaN(max)) {
        domain.yDomain = [Math.min(min, max), Math.max(min, max)] as NumberDomain;
      }
    }
    return domain;
  }, [paramNames.xMin, paramNames.xMax, paramNames.yMin, paramNames.yMax]);

  const [zoomDomain, setZoomDomainState] = React.useState<ZoomDomain>(readDomainFromUrl);

  const setZoomDomain = React.useCallback(
    (domain: ZoomDomain) => {
      setZoomDomainState(domain);
      if (typeof window === 'undefined') return;

      const url = new URL(window.location.href);
      // Clear existing params first
      url.searchParams.delete(paramNames.xMin);
      url.searchParams.delete(paramNames.xMax);
      url.searchParams.delete(paramNames.yMin);
      url.searchParams.delete(paramNames.yMax);

      if (domain.xDomain) {
        url.searchParams.set(paramNames.xMin, String(domain.xDomain[0]));
        url.searchParams.set(paramNames.xMax, String(domain.xDomain[1]));
      }
      if (domain.yDomain) {
        url.searchParams.set(paramNames.yMin, String(domain.yDomain[0]));
        url.searchParams.set(paramNames.yMax, String(domain.yDomain[1]));
      }

      window.history.replaceState(null, '', url.toString());
    },
    [paramNames.xMin, paramNames.xMax, paramNames.yMin, paramNames.yMax],
  );

  const resetZoom = React.useCallback(() => {
    setZoomDomain({});
    if (typeof window === 'undefined') return;

    const url = new URL(window.location.href);
    url.searchParams.delete(paramNames.xMin);
    url.searchParams.delete(paramNames.xMax);
    url.searchParams.delete(paramNames.yMin);
    url.searchParams.delete(paramNames.yMax);
    window.history.replaceState(null, '', url.toString());
  }, [paramNames.xMin, paramNames.xMax, paramNames.yMin, paramNames.yMax]);

  return {
    zoomDomain,
    setZoomDomain,
    resetZoom,
  };
}
