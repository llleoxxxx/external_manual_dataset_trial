import React, { useState } from 'react';
import { Gauge, GaugeChart, Label, Legend, ResponsiveContainer, Tooltip } from '../../../../src';
import { RechartsHookInspector } from '../../../storybook-addon-recharts';

export default {
  component: GaugeChart,
};

export const API = {
  name: 'Simple',
  render: (args: Record<string, any>) => {
    return (
      <ResponsiveContainer width="100%" height={300}>
        <GaugeChart {...args}>
          <Gauge value={65} min={0} max={100} fill="#ff7300" />
          <Tooltip />
          <RechartsHookInspector />
        </GaugeChart>
      </ResponsiveContainer>
    );
  },
  args: {
    width: 500,
    height: 300,
  },
};

export const BasicGauge = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={300}>
        <Gauge value={75} min={0} max={100} fill="#4CAF50" isAnimationActive={false} />
      </GaugeChart>
    );
  },
};

export const GaugeWithNeedle = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={300}>
        <Gauge value={72} min={0} max={100} fill="#2196F3" needle={{ needleLength: '55%', needleWidth: 4 }} isAnimationActive={false} />
      </GaugeChart>
    );
  },
};

export const FullCircleGauge = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={400} startAngle={0} endAngle={360}>
        <Gauge value={65} min={0} max={100} fill="#9C27B0" needle={{ needleLength: '55%', needleWidth: 4 }} isAnimationActive={false} />
        <Label position="center" fill="#333" fontSize={28} fontWeight="bold" dy={20}>
          65
        </Label>
      </GaugeChart>
    );
  },
};

export const InteractiveGauge = {
  render: (args: Record<string, any>) => {
    const [value, setValue] = useState(42);
    return (
      <>
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={e => setValue(Number(e.target.value))}
          style={{ width: 400, display: 'block', marginBottom: 10 }}
        />
        <GaugeChart width={400} height={300}>
          <Gauge value={value} min={0} max={100} fill="#E91E63" needle={{ needleLength: '55%', needleWidth: 4 }} animationBegin={0} animationDuration={300} />
        </GaugeChart>
      </>
    );
  },
};

export const RiskLevelGauge = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={300}>
        <Gauge value={85} min={0} max={100} fill="#F44336" backgroundFill="#FFCDD2" needle={{ needleLength: '55%' }} isAnimationActive={false} />
        <Label position="center" fill="#333" fontSize={24} fontWeight="bold" dy={20}>
          85
        </Label>
      </GaugeChart>
    );
  },
};

export const TemperatureGauge = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={300} startAngle={-45} endAngle={225}>
        <Gauge value={22} min={-20} max={50} fill="#FF5722" needle={{ needleLength: '55%' }} isAnimationActive={false} />
        <Label position="center" fill="#333" fontSize={20} fontWeight="bold" dy={20}>
          22°C
        </Label>
      </GaugeChart>
    );
  },
};

export const DonutGauge = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={300}>
        <Gauge value={68} min={0} max={100} innerRadius="70%" outerRadius="90%" fill="#00BCD4" isAnimationActive={false} />
        <Label position="center" fill="#333" fontSize={32} fontWeight="bold">
          68%
        </Label>
      </GaugeChart>
    );
  },
};

export const GaugeWithLegend = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={350}>
        <Gauge value={55} min={0} max={100} fill="#3F51B5" name="Performance" isAnimationActive={false} />
        <Legend />
        <Tooltip />
      </GaugeChart>
    );
  },
};

export const GaugeWithTicks = {
  render: (args: Record<string, any>) => {
    return (
      <GaugeChart width={400} height={300}>
        <Gauge
          value={72}
          min={0}
          max={100}
          fill="#2196F3"
          needle={{ needleLength: '55%', needleWidth: 4 }}
          tickCount={11}
          tickLine
          tickLabels={{ formatter: (v: number) => `${v}%` }}
          isAnimationActive={false}
        />
      </GaugeChart>
    );
  },
};
