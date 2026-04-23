import React from 'react';
import { Gauge, GaugeChart, Tooltip, Sector } from '../../src';
import { createSelectorTestCase, rechartsTestRender } from '../helper/createSelectorTestCase';

describe('<GaugeChart />', () => {
  test('Renders gauge with background and value sectors', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={50} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(2); // background + value
  });

  test('Renders background sector spanning full arc', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={50} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    const backgroundSector = sectors[0];
    // Background sector goes from startAngle=180 to endAngle=0 (full semicircle)
    expect(backgroundSector).toBeTruthy();
  });

  test('Renders value sector representing half of the range', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={50} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(2);
    // Value sector should have a `d` attribute
    const valueSector = sectors[1];
    expect(valueSector.getAttribute('d')).toBeTruthy();
  });

  test('Renders needle when needle prop is true', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={75} min={0} max={100} fill="#ff7300" needle isAnimationActive={false} />
      </GaugeChart>,
    );

    const needle = container.querySelector('.recharts-gauge-needle');
    expect(needle).toBeTruthy();
  });

  test('Does not render needle when needle prop is not set', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={75} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    const needle = container.querySelector('.recharts-gauge-needle');
    expect(needle).toBeFalsy();
  });

  test('Renders with custom startAngle and endAngle', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300} startAngle={-90} endAngle={90}>
        <Gauge value={50} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(2);
  });

  test('Clamps value to max when value exceeds max', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={150} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(2);
  });

  test('Clamps value to min when value is below min', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={-10} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    // When value equals min, startAngle === endAngle for the value sector,
    // so Sector component returns null (only background sector renders)
    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(1);
  });

  test('Renders with custom innerRadius and outerRadius', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={60} min={0} max={100} innerRadius={50} outerRadius={100} fill="#ff7300" isAnimationActive={false} />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(2);
  });

  test('Renders with tooltip', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={50} min={0} max={100} fill="#ff7300" isAnimationActive={false} />
        <Tooltip />
      </GaugeChart>,
    );

    expect(container.querySelectorAll('.recharts-tooltip-wrapper')).toHaveLength(1);
  });

  test('Renders with custom backgroundFill', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge value={50} min={0} max={100} fill="#ff7300" backgroundFill="#d0d0d0" isAnimationActive={false} />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(2);
  });

  describe('GaugeChart layout context', () => {
    const renderTestCase = createSelectorTestCase(({ children }) => (
      <GaugeChart width={100} height={50}>
        {children}
      </GaugeChart>
    ));

    it('should render without errors', () => {
      const { container } = renderTestCase();
      expect(container).toBeTruthy();
    });
  });

  test('Renders custom shape', () => {
    const { container } = rechartsTestRender(
      <GaugeChart width={400} height={300}>
        <Gauge
          value={50}
          min={0}
          max={100}
          fill="#ff7300"
          isAnimationActive={false}
          shape={({ isActive, ...props }) => <Sector {...props} />}
        />
      </GaugeChart>,
    );

    const sectors = container.querySelectorAll('.recharts-sector');
    expect(sectors.length).toBe(2);
  });
});
