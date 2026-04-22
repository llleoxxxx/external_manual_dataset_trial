import React, { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
  Zoom,
  useZoomState,
  useZoomUrlState,
  ZoomDomain,
} from '../../../../../src';
import { RechartsHookInspector } from '../../../../storybook-addon-recharts';

export default {
  component: Zoom,
  argTypes: {
    zoomAxis: {
      control: 'select',
      options: ['x', 'y', 'xy'],
    },
    disabled: {
      control: 'boolean',
    },
  },
};

/**
 * Generate stock-like data with trends, volatility clusters, and spikes.
 */
function generateStockData(count: number) {
  const data = [];
  let price = 100;
  let trend = 0;
  for (let i = 0; i < count; i++) {
    if (i % 80 === 0) {
      trend = (Math.random() - 0.5) * 0.5;
    }
    const volatilityMult = 1 + 2 * Math.exp(-((i % 200 - 100) ** 2) / 2000);
    const noise = (Math.random() - 0.5) * 3 * volatilityMult;
    price = price + trend + noise;
    price = Math.max(price, 10);
    const spike = Math.random() < 0.005 ? (Math.random() - 0.5) * 15 : 0;

    data.push({
      index: i,
      price: Math.round((price + spike) * 100) / 100,
      ma20: Math.round((price + (Math.random() - 0.5) * 2) * 100) / 100,
    });
  }
  return data;
}

/**
 * Generate sensor data with anomalies only visible when zoomed in.
 */
function generateSensorData(count: number) {
  const data = [];
  const anomalyStart1 = Math.floor(count * 0.3);
  const anomalyEnd1 = anomalyStart1 + Math.floor(count * 0.005);
  const anomalyStart2 = Math.floor(count * 0.7);
  const anomalyEnd2 = anomalyStart2 + Math.floor(count * 0.003);

  for (let i = 0; i < count; i++) {
    const base = Math.sin(i / 20) * 50 + Math.sin(i / 7) * 20 + Math.sin(i / 3) * 5;
    const anomaly1 = i > anomalyStart1 && i < anomalyEnd1 ? Math.sin((i - anomalyStart1) * 0.5) * 80 : 0;
    const anomaly2 = i > anomalyStart2 && i < anomalyEnd2 ? (Math.random() - 0.5) * 60 : 0;
    const micro = Math.sin(i * 2) * 2;
    const noise = (Math.random() - 0.5) * 4;

    data.push({
      index: i,
      sensorA: Math.round((base + anomaly1 + anomaly2 + micro + noise + 200) * 100) / 100,
      sensorB: Math.round((base * 0.6 + anomaly1 * 0.3 + micro * 1.5 + noise * 1.2 + 150) * 100) / 100,
    });
  }
  return data;
}

// Lazy: only generated when a story component mounts
function useStockData(count: number) {
  return useMemo(() => generateStockData(count), [count]);
}

function useSensorData(count: number) {
  return useMemo(() => generateSensorData(count), [count]);
}

/**
 * Basic LineChart with X-axis zoom
 */
function LineChartZoomXRender(args: { zoomAxis: 'x' | 'y' | 'xy' }) {
  const data = useStockData(500);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
  const isZoomed = !!(zoomDomain.xDomain || zoomDomain.yDomain);
  const visibleCount = zoomDomain.xDomain
    ? Math.round(zoomDomain.xDomain[1] - zoomDomain.xDomain[0])
    : data.length;

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 14, color: '#666' }}>
          {data.length} data points — drag on the chart to zoom in
        </span>
        <button
          onClick={resetZoom}
          disabled={!isZoomed}
          style={{ padding: '4px 12px', cursor: isZoomed ? 'pointer' : 'default' }}
        >
          Reset Zoom
        </button>
        <span style={{ fontSize: 12, color: '#999' }}>Visible: ~{visibleCount} points</span>
        {zoomDomain.xDomain && (
          <span style={{ fontSize: 12, color: '#8884d8' }}>
            X: [{zoomDomain.xDomain[0]?.toFixed(0)}, {zoomDomain.xDomain[1]?.toFixed(0)}]
          </span>
        )}
      </div>
      <LineChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="index"
          type="number"
          domain={zoomDomain.xDomain ?? ['dataMin', 'dataMax']}
          allowDataOverflow
        />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Line dataKey="price" stroke="#8884d8" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Line dataKey="ma20" stroke="#82ca9d" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis={args.zoomAxis ?? 'x'} onZoomChange={setZoomDomain} />
        <RechartsHookInspector />
      </LineChart>
    </div>
  );
}

export const LineChartZoomX = {
  render: LineChartZoomXRender,
  args: {
    zoomAxis: 'x',
  },
};

/**
 * AreaChart with XY zoom (both axes)
 */
function AreaChartZoomXYRender(args: { zoomAxis: 'x' | 'y' | 'xy' }) {
  const data = useStockData(500);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
  const isZoomed = !!(zoomDomain.xDomain || zoomDomain.yDomain);

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 14, color: '#666' }}>
          {data.length} data points — drag a rectangle to zoom into a region
        </span>
        <button
          onClick={resetZoom}
          disabled={!isZoomed}
          style={{ padding: '4px 12px', cursor: isZoomed ? 'pointer' : 'default' }}
        >
          Reset Zoom
        </button>
        {zoomDomain.xDomain && (
          <span style={{ fontSize: 12, color: '#8884d8' }}>
            X: [{zoomDomain.xDomain[0]?.toFixed(0)}, {zoomDomain.xDomain[1]?.toFixed(0)}]
          </span>
        )}
        {zoomDomain.yDomain && (
          <span style={{ fontSize: 12, color: '#82ca9d', marginLeft: 8 }}>
            Y: [{zoomDomain.yDomain[0]?.toFixed(1)}, {zoomDomain.yDomain[1]?.toFixed(1)}]
          </span>
        )}
      </div>
      <AreaChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="index"
          type="number"
          domain={zoomDomain.xDomain ?? ['dataMin', 'dataMax']}
          allowDataOverflow
        />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Area dataKey="price" stroke="#8884d8" fill="#8884d8" fillOpacity={0.3} dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis={args.zoomAxis ?? 'xy'} onZoomChange={setZoomDomain} />
        <RechartsHookInspector />
      </AreaChart>
    </div>
  );
}

export const AreaChartZoomXY = {
  render: AreaChartZoomXYRender,
  args: {
    zoomAxis: 'xy',
  },
};

/**
 * LineChart with Y-axis zoom only
 */
function LineChartZoomYRender() {
  const data = useStockData(500);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 14, color: '#666' }}>
          Drag vertically to zoom the Y-axis — focus on a value range
        </span>
        <button
          onClick={resetZoom}
          disabled={!zoomDomain.yDomain}
          style={{ padding: '4px 12px', cursor: zoomDomain.yDomain ? 'pointer' : 'default' }}
        >
          Reset Zoom
        </button>
        {zoomDomain.yDomain && (
          <span style={{ fontSize: 12, color: '#999' }}>
            Y: [{zoomDomain.yDomain[0]?.toFixed(1)}, {zoomDomain.yDomain[1]?.toFixed(1)}]
          </span>
        )}
      </div>
      <LineChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="index" type="number" />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Line dataKey="price" stroke="#8884d8" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Line dataKey="ma20" stroke="#82ca9d" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis="y" onZoomChange={setZoomDomain} />
        <RechartsHookInspector />
      </LineChart>
    </div>
  );
}

export const LineChartZoomY = {
  render: LineChartZoomYRender,
};

/**
 * LineChart with multi-level zoom (zoom into zoomed area)
 */
function LineChartMultiLevelZoomRender() {
  const data = useStockData(500);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
  const [zoomHistory, setZoomHistory] = useState<ZoomDomain[]>([]);

  const handleZoomChange = (domain: ZoomDomain) => {
    setZoomHistory(prev => [...prev, zoomDomain]);
    setZoomDomain(domain);
  };

  const handleBack = () => {
    if (zoomHistory.length > 0) {
      const previous = zoomHistory[zoomHistory.length - 1];
      setZoomHistory(prev => prev.slice(0, -1));
      setZoomDomain(previous);
    }
  };

  const handleReset = () => {
    setZoomHistory([]);
    resetZoom();
  };

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 14, color: '#666' }}>
          Zoom multiple times to drill down — each zoom goes deeper
        </span>
        <button onClick={handleBack} disabled={zoomHistory.length === 0} style={{ padding: '4px 12px' }}>
          Back
        </button>
        <button
          onClick={handleReset}
          disabled={!zoomDomain.xDomain && !zoomDomain.yDomain}
          style={{ padding: '4px 12px' }}
        >
          Reset
        </button>
        <span style={{ fontSize: 12, color: '#999' }}>Zoom depth: {zoomHistory.length}</span>
      </div>
      <LineChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="index"
          type="number"
          domain={zoomDomain.xDomain ?? ['dataMin', 'dataMax']}
          allowDataOverflow
        />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Line dataKey="price" stroke="#8884d8" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis="x" onZoomChange={handleZoomChange} />
        <RechartsHookInspector />
      </LineChart>
    </div>
  );
}

export const LineChartMultiLevelZoom = {
  render: LineChartMultiLevelZoomRender,
};

/**
 * Large dataset with hidden anomalies (2000 points)
 * Demonstrates the key use case: finding details in dense data that are invisible at full zoom.
 */
function LargeDatasetZoomRender() {
  const data = useSensorData(2000);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
  const isZoomed = !!(zoomDomain.xDomain || zoomDomain.yDomain);
  const visibleCount = zoomDomain.xDomain
    ? Math.round(zoomDomain.xDomain[1] - zoomDomain.xDomain[0])
    : data.length;
  // Anomaly locations relative to data count
  const anomaly1Range = `${Math.floor(data.length * 0.3)}-${Math.floor(data.length * 0.3 + data.length * 0.005)}`;
  const anomaly2Range = `${Math.floor(data.length * 0.7)}-${Math.floor(data.length * 0.7 + data.length * 0.003)}`;

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 14, color: '#666' }}>
          {data.length} sensor points — zoom in to discover anomalies near index {anomaly1Range} and {anomaly2Range}
        </span>
        <button
          onClick={resetZoom}
          disabled={!isZoomed}
          style={{ padding: '4px 12px', cursor: isZoomed ? 'pointer' : 'default' }}
        >
          Reset Zoom
        </button>
        <span style={{ fontSize: 12, color: '#999' }}>Visible: ~{visibleCount} points</span>
        {zoomDomain.xDomain && (
          <span style={{ fontSize: 12, color: '#8884d8' }}>
            X: [{zoomDomain.xDomain[0]?.toFixed(0)}, {zoomDomain.xDomain[1]?.toFixed(0)}]
          </span>
        )}
      </div>
      <LineChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="index"
          type="number"
          domain={zoomDomain.xDomain ?? ['dataMin', 'dataMax']}
          allowDataOverflow
        />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Line dataKey="sensorA" stroke="#8884d8" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Line dataKey="sensorB" stroke="#82ca9d" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis="xy" onZoomChange={setZoomDomain} />
        <RechartsHookInspector />
      </LineChart>
    </div>
  );
}

export const LargeDatasetZoom = {
  render: LargeDatasetZoomRender,
};

/**
 * Toggle zoom on/off with the disabled prop.
 * When disabled, the zoom overlay is removed and mouse events pass through.
 */
function DisabledZoomRender() {
  const data = useStockData(500);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
  const [zoomEnabled, setZoomEnabled] = useState(true);
  const isZoomed = !!(zoomDomain.xDomain || zoomDomain.yDomain);

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={zoomEnabled}
            onChange={e => setZoomEnabled(e.target.checked)}
          />
          Enable Zoom
        </label>
        <button
          onClick={resetZoom}
          disabled={!isZoomed}
          style={{ padding: '4px 12px', cursor: isZoomed ? 'pointer' : 'default' }}
        >
          Reset Zoom
        </button>
        <span style={{ fontSize: 12, color: '#999' }}>
          {zoomEnabled ? 'Zoom: ON — drag on chart to zoom' : 'Zoom: OFF — chart is read-only'}
        </span>
        {zoomDomain.xDomain && (
          <span style={{ fontSize: 12, color: '#8884d8' }}>
            X: [{zoomDomain.xDomain[0]?.toFixed(0)}, {zoomDomain.xDomain[1]?.toFixed(0)}]
          </span>
        )}
      </div>
      <LineChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="index"
          type="number"
          domain={zoomDomain.xDomain ?? ['dataMin', 'dataMax']}
          allowDataOverflow
        />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Line dataKey="price" stroke="#8884d8" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Line dataKey="ma20" stroke="#82ca9d" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis="x" onZoomChange={setZoomDomain} disabled={!zoomEnabled} />
        <RechartsHookInspector />
      </LineChart>
    </div>
  );
}

export const DisabledZoom = {
  render: DisabledZoomRender,
};

/**
 * Customize the selection rectangle appearance.
 * Supports: fill, fillOpacity, stroke, strokeOpacity, strokeWidth, strokeDasharray,
 * plus selectionProps for any additional SVG attributes (rx, ry, filter, etc.).
 */
function CustomSelectionStyleRender() {
  const data = useStockData(500);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomState();
  const [style, setStyle] = useState<'dashed' | 'ghost' | 'highlight'>('dashed');
  const isZoomed = !!(zoomDomain.xDomain || zoomDomain.yDomain);

  const presets: Record<string, React.ComponentPropsWithoutRef<typeof Zoom>> = {
    dashed: {
      fill: 'rgba(255, 165, 0, 0.15)',
      fillOpacity: 0.6,
      stroke: 'rgba(255, 140, 0, 0.8)',
      strokeOpacity: 1,
      strokeWidth: 2,
      strokeDasharray: '8 4',
      selectionProps: { rx: 6, ry: 6 },
    },
    ghost: {
      fill: 'rgba(100, 100, 100, 0.05)',
      fillOpacity: 1,
      stroke: 'rgba(100, 100, 100, 0.4)',
      strokeOpacity: 0.5,
      strokeWidth: 1,
      strokeDasharray: '4 2 1 2',
    },
    highlight: {
      fill: 'rgba(0, 200, 100, 0.3)',
      fillOpacity: 0.8,
      stroke: 'rgba(0, 180, 80, 1)',
      strokeOpacity: 1,
      strokeWidth: 3,
      strokeDasharray: '',
      selectionProps: { rx: 4, ry: 4 },
    },
  };

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {Object.keys(presets).map(key => (
          <button
            key={key}
            onClick={() => setStyle(key as 'dashed' | 'ghost' | 'highlight')}
            style={{
              padding: '4px 12px',
              cursor: 'pointer',
              fontWeight: style === key ? 'bold' : 'normal',
              border: style === key ? '2px solid #8884d8' : '1px solid #ccc',
            }}
          >
            {key}
          </button>
        ))}
        <button
          onClick={resetZoom}
          disabled={!isZoomed}
          style={{ padding: '4px 12px', cursor: isZoomed ? 'pointer' : 'default' }}
        >
          Reset Zoom
        </button>
      </div>
      <LineChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="index"
          type="number"
          domain={zoomDomain.xDomain ?? ['dataMin', 'dataMax']}
          allowDataOverflow
        />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Line dataKey="price" stroke="#8884d8" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Line dataKey="ma20" stroke="#82ca9d" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis="x" onZoomChange={setZoomDomain} {...presets[style]} />
        <RechartsHookInspector />
      </LineChart>
    </div>
  );
}

export const CustomSelectionStyle = {
  render: CustomSelectionStyleRender,
};

/**
 * Zoom state persisted in URL search params.
 * Refresh the page or copy the URL — the zoom state is restored from the URL.
 */
function UrlStateZoomRender() {
  const data = useStockData(500);
  const { zoomDomain, setZoomDomain, resetZoom } = useZoomUrlState();
  const isZoomed = !!(zoomDomain.xDomain || zoomDomain.yDomain);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
  };

  return (
    <div>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 14, color: '#666' }}>
          Zoom state is saved in the URL — refresh or share the link to restore
        </span>
        <button
          onClick={resetZoom}
          disabled={!isZoomed}
          style={{ padding: '4px 12px', cursor: isZoomed ? 'pointer' : 'default' }}
        >
          Reset Zoom
        </button>
        {isZoomed && (
          <button onClick={handleCopyUrl} style={{ padding: '4px 12px', cursor: 'pointer' }}>
            Copy URL
          </button>
        )}
      </div>
      {isZoomed && (
        <div style={{ marginBottom: 4, fontSize: 12, color: '#888', wordBreak: 'break-all' }}>
          URL: {window.location.search || '(no params)'}
        </div>
      )}
      <LineChart width={800} height={400} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="index"
          type="number"
          domain={zoomDomain.xDomain ?? ['dataMin', 'dataMax']}
          allowDataOverflow
        />
        <YAxis domain={zoomDomain.yDomain ?? ['auto', 'auto']} allowDataOverflow />
        <Tooltip />
        <Line dataKey="price" stroke="#8884d8" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Line dataKey="ma20" stroke="#82ca9d" dot={false} isAnimationActive={false} strokeWidth={1} />
        <Zoom zoomAxis="x" onZoomChange={setZoomDomain} />
        <RechartsHookInspector />
      </LineChart>
    </div>
  );
}

export const UrlStateZoom = {
  render: UrlStateZoomRender,
};
