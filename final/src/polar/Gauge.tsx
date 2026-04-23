import * as React from 'react';
import { ReactElement, ReactNode, SVGProps, useCallback, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';

import { selectGaugeSectors } from '../state/selectors/gaugeSelectors';
import { useAppSelector } from '../state/hooks';
import { Layer } from '../container/Layer';
import { Sector } from '../shape/Sector';
import { getMaxRadius, polarToCartesian } from '../util/PolarUtils';
import { getPercentValue, interpolate, isNumber } from '../util/DataUtils';
import {
  AnimationDuration,
  ChartOffsetInternal,
  Coordinate,
  EasingInput,
  GeometrySector,
} from '../util/types';
import { Shape } from '../util/ActiveShapeUtils';
import {
  useMouseClickItemDispatch,
  useMouseEnterItemDispatch,
  useMouseLeaveItemDispatch,
} from '../context/tooltipContext';
import { TooltipPayload, TooltipPayloadConfiguration } from '../state/tooltipSlice';
import { SetTooltipEntrySettings } from '../state/SetTooltipEntrySettings';
import {
  selectActiveTooltipDataKey,
  selectActiveTooltipGraphicalItemId,
  selectActiveTooltipIndex,
} from '../state/selectors/tooltipSelectors';
import { SetPolarLegendPayload } from '../state/SetLegendPayload';
import { DATA_ITEM_GRAPHICAL_ITEM_ID_ATTRIBUTE_NAME, DATA_ITEM_INDEX_ATTRIBUTE_NAME } from '../util/Constants';
import { useAnimationId } from '../util/useAnimationId';
import { RequiresDefaultProps, resolveDefaultProps } from '../util/resolveDefaultProps';
import { RegisterGraphicalItemId } from '../context/RegisterGraphicalItemId';
import { SetPolarGraphicalItem } from '../state/SetGraphicalItem';
import { GaugePresentationProps, GaugeSettings, TickLabelProps, TickLineProps } from '../state/types/GaugeSettings';
import { svgPropertiesNoEvents, SVGPropsNoEvents } from '../util/svgPropertiesNoEvents';
import { JavascriptAnimate } from '../animation/JavascriptAnimate';
import { GraphicalItemId } from '../state/graphicalItemsSlice';
import { ZIndexable, ZIndexLayer } from '../zIndex/ZIndexLayer';
import { DefaultZIndexes } from '../zIndex/DefaultZIndexes';
import { WithIdRequired } from '../util/useUniqueId';

// ─── Data Types ──────────────────────────────────────────────────────────────

export type GaugeSectorData = GeometrySector & {
  dataKey?: string;
  midAngle?: number;
  middleRadius?: number;
  payload?: any;
  percent?: number;
  value: number;
  tooltipPayload?: TooltipPayload;
  tooltipPosition?: Coordinate;
  name?: string | number;
};

export type GaugeSectorDataItem = GaugePresentationProps &
  GaugeCoordinate &
  GaugeSectorData & {
    cornerRadius: number | undefined;
  };

export type GaugeSectorShapeProps = GaugeSectorDataItem & { isActive: boolean; index: number };
export type GaugeShape = ReactNode | ((props: GaugeSectorShapeProps, index: number) => React.ReactElement);

export type GaugeCoordinate = {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  maxRadius: number;
};

// ─── Needle (pointer) types ──────────────────────────────────────────────────

export type NeedleProps = {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  value: number;
  min: number;
  max: number;
  startAngle: number;
  endAngle: number;
  /** Length of the needle as percentage of the radius. @defaultValue 80 */
  needleLength?: number | string;
  /** Width of the needle at its base. @defaultValue 6 */
  needleWidth?: number;
  stroke?: string;
  fill?: string;
};

const defaultNeedleProps = {
  needleLength: '80%',
  needleWidth: 6,
  stroke: '#4a4a4a',
  fill: '#4a4a4a',
} as const;

function GaugeNeedle(needleProps: NeedleProps) {
  const props = resolveDefaultProps(needleProps, defaultNeedleProps);
  const { cx, cy, innerRadius, outerRadius, value, min, max, startAngle, endAngle, needleLength, needleWidth, stroke, fill } = props;

  const maxRadius = Math.max(outerRadius, 1);
  const length = getPercentValue(needleLength!, maxRadius, maxRadius * 0.8);
  const range = max - min;
  const angle = range === 0 ? startAngle : startAngle + ((value - min) / range) * (endAngle - startAngle);

  const tipPoint = polarToCartesian(cx, cy, length, angle);
  const baseLeft = polarToCartesian(cx, cy, needleWidth! / 2, angle + 90);
  const baseRight = polarToCartesian(cx, cy, needleWidth! / 2, angle - 90);

  const d = `M ${baseLeft.x},${baseLeft.y} L ${tipPoint.x},${tipPoint.y} L ${baseRight.x},${baseRight.y} Z`;

  return <path d={d} stroke={stroke} fill={fill} className="recharts-gauge-needle" />;
}

// ─── Gauge Component Props ───────────────────────────────────────────────────

interface GaugeDef {
  cx?: number | string;
  cy?: number | string;
  startAngle?: number;
  endAngle?: number;
  innerRadius?: number | string;
  outerRadius?: number | string;
  cornerRadius?: number | string;
}

interface GaugeProps<DataPointType = any>
  extends GaugeDef,
    ZIndexable {
  /** The current value to display on the gauge. @defaultValue 0 */
  value?: number;
  /** The minimum value of the gauge range. @defaultValue 0 */
  min?: number;
  /** The maximum value of the gauge range. @defaultValue 100 */
  max?: number;
  /** Fill color for the value arc. @defaultValue #808080 */
  fill?: string;
  /** Fill color for the background arc. @defaultValue #e0e0e0 */
  backgroundFill?: string;
  className?: string;
  hide?: boolean;
  id?: string;
  name?: string | number;
  /** If set false, animation of gauge will be disabled.
   * If set "auto", the animation will be disabled in SSR and will respect the user's prefers-reduced-motion system preference for accessibility.
   * @defaultValue auto
   */
  isAnimationActive?: boolean | 'auto';
  /** @defaultValue 400 */
  animationBegin?: number;
  /** @defaultValue 1500 */
  animationDuration?: AnimationDuration;
  /** @defaultValue ease */
  animationEasing?: EasingInput;
  onAnimationEnd?: () => void;
  onAnimationStart?: () => void;
  rootTabIndex?: number;
  /** The max radius of gauge */
  maxRadius?: number;
  /** Custom shape for the value sector. Can be a ReactElement, function, or object. */
  shape?: GaugeShape;
  /** Render a needle/pointer indicator. @defaultValue false */
  needle?: boolean | NeedleProps;
  /** Number of tick marks to display along the arc. @defaultValue undefined */
  tickCount?: number;
  /** Show tick lines along the arc. Can be a boolean or an object with tick line props. @defaultValue undefined */
  tickLine?: boolean | TickLineProps;
  /** Show tick labels along the arc. Can be a boolean or an object with tick label props. @defaultValue undefined */
  tickLabels?: boolean | TickLabelProps;
  /**
   * Z-Index of this component and its children. The higher the value,
   * the more on top it will be rendered.
   * Components with higher zIndex will appear in front of components with lower zIndex.
   * If undefined or 0, the content is rendered in the default layer without portals.
   * @defaultValue 100
   */
  zIndex?: number;
}

type GaugeSvgAttributes = Omit<SVGProps<SVGPathElement>, 'ref'>;

export type Props<DataPointType = any> = GaugeSvgAttributes & GaugeProps<DataPointType>;

// ─── Sector computation ──────────────────────────────────────────────────────

const parseCoordinateOfGauge = (
  gaugeSettings: GaugeSettings,
  offset: ChartOffsetInternal,
): GaugeCoordinate => {
  const { top, left, width, height } = offset;
  const maxGaugeRadius = getMaxRadius(width, height);
  const cx = left + getPercentValue(gaugeSettings.cx, width, width / 2);
  const cy = top + getPercentValue(gaugeSettings.cy, height, height / 2);
  const innerRadius = getPercentValue(gaugeSettings.innerRadius, maxGaugeRadius, 0);
  const outerRadius = getPercentValue(gaugeSettings.outerRadius, maxGaugeRadius, maxGaugeRadius * 0.8);
  const maxR = gaugeSettings.maxRadius || Math.sqrt(width * width + height * height) / 2;

  return { cx, cy, innerRadius, outerRadius, maxRadius: maxR };
};

export type GaugeComputeParams = {
  gaugeSettings: GaugeSettings;
  offset: ChartOffsetInternal;
};

export function computeGaugeSectors({
  gaugeSettings,
  offset,
}: GaugeComputeParams): ReadonlyArray<GaugeSectorDataItem> | undefined {
  const { cornerRadius, startAngle, endAngle, value, min, max, fill, backgroundFill } = gaugeSettings;
  const coordinate = parseCoordinateOfGauge(gaugeSettings, offset);

  const range = max - min;
  const clampedValue = Math.min(Math.max(value, min), max);
  const percent = range === 0 ? 0 : (clampedValue - min) / range;

  const deltaAngle = endAngle - startAngle;
  const valueEndAngle = startAngle + percent * deltaAngle;
  const midAngle = (startAngle + valueEndAngle) / 2;
  const middleRadius = (coordinate.innerRadius + coordinate.outerRadius) / 2;

  const tooltipPayload: TooltipPayload = [
    {
      name: gaugeSettings.name ?? '',
      value: clampedValue,
      payload: { value: clampedValue, min, max },
      dataKey: 'value',
      type: undefined,
      color: fill,
      fill,
      graphicalItemId: gaugeSettings.id,
    },
  ];
  const tooltipPosition = polarToCartesian(coordinate.cx, coordinate.cy, middleRadius, midAngle);

  // Background sector (full arc)
  const backgroundSector: GaugeSectorDataItem = {
    ...gaugeSettings.presentationProps,
    ...coordinate,
    value: clampedValue,
    dataKey: 'value',
    startAngle,
    endAngle,
    midAngle: (startAngle + endAngle) / 2,
    middleRadius,
    tooltipPosition,
    tooltipPayload,
    percent: 1,
    cornerRadius: typeof cornerRadius === 'string' ? parseFloat(cornerRadius) : cornerRadius,
    fill: backgroundFill,
    stroke: 'none',
    name: gaugeSettings.name != null ? String(gaugeSettings.name) : undefined,
    payload: { value: clampedValue, min, max },
  };

  // Value sector (partial arc)
  const valueSector: GaugeSectorDataItem = {
    ...gaugeSettings.presentationProps,
    ...coordinate,
    value: clampedValue,
    dataKey: 'value',
    startAngle,
    endAngle: valueEndAngle,
    midAngle,
    middleRadius,
    tooltipPosition,
    tooltipPayload,
    percent,
    cornerRadius: typeof cornerRadius === 'string' ? parseFloat(cornerRadius) : cornerRadius,
    fill,
    name: gaugeSettings.name != null ? String(gaugeSettings.name) : undefined,
    payload: { value: clampedValue, min, max },
  };

  return [backgroundSector, valueSector];
}

// ─── Internal sub-components ─────────────────────────────────────────────────

const SetGaugeTooltipEntrySettings = React.memo(
  ({ sectors, fill, name, hide, id }: Pick<GaugeInternalProps, 'sectors' | 'fill' | 'name' | 'hide' | 'id'>) => {
    // For gauge, only the value sector (index 1) has meaningful tooltip
    const valueSector = sectors?.[1];
    if (valueSector == null) {
      return null;
    }

    const tooltipEntrySettings: TooltipPayloadConfiguration = {
      dataDefinedOnItem: [valueSector.tooltipPayload],
      getPosition: () => valueSector.tooltipPosition,
      settings: {
        stroke: valueSector.stroke,
        strokeWidth: valueSector.strokeWidth,
        fill,
        dataKey: 'value',
        nameKey: undefined,
        name: String(name ?? ''),
        hide,
        type: undefined,
        color: fill,
        unit: '',
        graphicalItemId: id,
      },
    };
    return <SetTooltipEntrySettings tooltipEntrySettings={tooltipEntrySettings} />;
  },
);

function SetGaugePayloadLegend({ id, fill, name, value }: { id: GraphicalItemId; fill: string; name: string | number | undefined; value: number }) {
  const legendPayload = useMemo(
    () => [
      {
        value: name != null ? String(name) : '',
        dataKey: 'value',
        color: fill,
        payload: { value },
        type: 'rect' as const,
      },
    ],
    [fill, name, value],
  );

  return <SetPolarLegendPayload legendPayload={legendPayload} />;
}

// ─── Gauge sectors rendering ─────────────────────────────────────────────────

const defaultTickLineProps = {
  length: '10%',
  stroke: '#666',
  strokeWidth: 1,
} as const;

const defaultTickLabelProps = {
  fontSize: 12,
  fill: '#666',
  offset: 12,
} as const;

interface GaugeTicksProps {
  cx: number;
  cy: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  min: number;
  max: number;
  tickCount: number;
  tickLine: boolean | TickLineProps;
  tickLabels: boolean | TickLabelProps;
}

function GaugeTicks({ cx, cy, outerRadius, startAngle, endAngle, min, max, tickCount, tickLine, tickLabels: tickLabelsProp }: GaugeTicksProps) {
  const resolvedTickLine = resolveDefaultProps(
    typeof tickLine === 'object' ? tickLine : {},
    defaultTickLineProps,
  );
  const resolvedTickLabel = resolveDefaultProps(
    typeof tickLabelsProp === 'object' ? tickLabelsProp : {},
    defaultTickLabelProps,
  );

  const range = max - min;
  const deltaAngle = endAngle - startAngle;
  const tickLineLength = getPercentValue(resolvedTickLine.length!, outerRadius, outerRadius * 0.1);

  const ticks = [];
  for (let i = 0; i < tickCount; i++) {
    const fraction = tickCount <= 1 ? 0 : i / (tickCount - 1);
    const angle = startAngle + fraction * deltaAngle;
    const tickValue = min + fraction * range;

    const innerPoint = polarToCartesian(cx, cy, outerRadius, angle);
    const outerTickPoint = polarToCartesian(cx, cy, outerRadius + tickLineLength, angle);

    const tick = (
      <React.Fragment key={`tick-${i}`}>
        {tickLine && (
          <line
            x1={innerPoint.x}
            y1={innerPoint.y}
            x2={outerTickPoint.x}
            y2={outerTickPoint.y}
            stroke={resolvedTickLine.stroke}
            strokeWidth={resolvedTickLine.strokeWidth}
            className="recharts-gauge-tick-line"
          />
        )}
        {tickLabelsProp && (() => {
          const labelRadius = outerRadius + tickLineLength + resolvedTickLabel.offset!;
          const labelPoint = polarToCartesian(cx, cy, labelRadius, angle);
          return (
            <text
              x={labelPoint.x}
              y={labelPoint.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={resolvedTickLabel.fontSize}
              fill={resolvedTickLabel.fill}
              className="recharts-gauge-tick-label"
            >
              {resolvedTickLabel.formatter
                ? resolvedTickLabel.formatter(tickValue, i)
                : tickValue}
            </text>
          );
        })()}
      </React.Fragment>
    );
    ticks.push(tick);
  }

  return <>{ticks}</>;
}

interface GaugeSectorsProps {
  sectors: ReadonlyArray<GaugeSectorDataItem>;
  shape: GaugeShape;
  id: GraphicalItemId;
}

function GaugeSectors({ sectors, shape, id }: GaugeSectorsProps) {
  const activeIndex = useAppSelector(selectActiveTooltipIndex);
  const activeDataKey = useAppSelector(selectActiveTooltipDataKey);
  const activeGraphicalItemId = useAppSelector(selectActiveTooltipGraphicalItemId);

  if (sectors == null || sectors.length === 0) {
    return null;
  }

  return (
    <>
      {sectors.map((entry: GaugeSectorDataItem, i: number) => {
        const graphicalItemMatches = activeGraphicalItemId == null || activeGraphicalItemId === id;
        const isActive = String(i) === activeIndex && (activeDataKey == null || 'value' === activeDataKey) && graphicalItemMatches;
        const sectorProps = {
          ...entry,
          tabIndex: -1,
          [DATA_ITEM_INDEX_ATTRIBUTE_NAME]: i,
          [DATA_ITEM_GRAPHICAL_ITEM_ID_ATTRIBUTE_NAME]: id,
        };

        return (
          <Layer
            key={`sector-${entry?.startAngle}-${entry?.endAngle}-${i}`}
            tabIndex={-1}
            className="recharts-gauge-sector"
          >
            <Shape option={shape} index={i} shapeType="sector" isActive={isActive} {...sectorProps} />
          </Layer>
        );
      })}
    </>
  );
}

// ─── Animation ───────────────────────────────────────────────────────────────

type WithoutId<T> = Omit<T, 'id'>;

interface InternalGaugeProps extends PropsWithResolvedDefaults {
  id: GraphicalItemId;
  sectors: ReadonlyArray<GaugeSectorDataItem>;
}

type GaugeInternalProps = GaugeSvgAttributes & InternalGaugeProps;

function SectorsWithAnimation({
  props,
  previousSectorsRef,
  id,
  needle,
  tickCount,
  tickLine,
  tickLabels,
}: {
  props: WithoutId<GaugeInternalProps>;
  previousSectorsRef: React.MutableRefObject<ReadonlyArray<GaugeSectorDataItem> | null>;
  id: GraphicalItemId;
  needle: boolean | NeedleProps | undefined;
  tickCount: number | undefined;
  tickLine: boolean | TickLineProps | undefined;
  tickLabels: boolean | TickLabelProps | undefined;
}) {
  const { sectors, isAnimationActive, animationBegin, animationDuration, animationEasing, onAnimationStart, onAnimationEnd, shape } = props;
  const animationId = useAnimationId(props, 'recharts-gauge-');

  const prevSectors = previousSectorsRef.current;
  const [isAnimating, setIsAnimating] = useState(false);

  const handleAnimationEnd = useCallback(() => {
    onAnimationEnd?.();
    setIsAnimating(false);
  }, [onAnimationEnd]);

  const handleAnimationStart = useCallback(() => {
    onAnimationStart?.();
    setIsAnimating(true);
  }, [onAnimationStart]);

  // Get coordinate info for needle from the value sector
  const valueSector = sectors?.[1];
  const backgroundSector = sectors?.[0];

  return (
    <JavascriptAnimate
      animationId={animationId}
      begin={animationBegin}
      duration={animationDuration}
      isActive={isAnimationActive}
      easing={animationEasing}
      onAnimationStart={handleAnimationStart}
      onAnimationEnd={handleAnimationEnd}
      key={animationId}
    >
      {(t: number) => {
        const stepData: GaugeSectorDataItem[] = [];

        sectors.forEach((entry, index) => {
          const prev = prevSectors && prevSectors[index];
          if (prev) {
            const endAngle = interpolate(prev.endAngle, entry.endAngle, t);
            stepData.push({
              ...entry,
              endAngle,
              midAngle: (entry.startAngle + endAngle) / 2,
            });
          } else {
            const endAngle = entry.startAngle + interpolate(0, entry.endAngle - entry.startAngle, t);
            stepData.push({
              ...entry,
              endAngle,
              midAngle: (entry.startAngle + endAngle) / 2,
            });
          }
        });

        previousSectorsRef.current = stepData;

        // Compute animated value for needle
        const animatedValueSector = stepData[1];
        const needleAngle = animatedValueSector
          ? animatedValueSector.endAngle
          : backgroundSector?.startAngle ?? 0;

        return (
          <Layer>
            <GaugeSectors sectors={stepData} shape={shape ?? undefined} id={id} />
            {tickCount != null && tickCount > 0 && (tickLine || tickLabels) && backgroundSector && (
              <GaugeTicks
                cx={backgroundSector.cx}
                cy={backgroundSector.cy}
                outerRadius={backgroundSector.outerRadius}
                startAngle={backgroundSector.startAngle}
                endAngle={backgroundSector.endAngle}
                min={props.min}
                max={props.max}
                tickCount={tickCount}
                tickLine={tickLine!}
                tickLabels={tickLabels!}
              />
            )}
            {needle && valueSector && (
              <GaugeNeedle
                {...(typeof needle === 'object' ? needle : {})}
                cx={valueSector.cx}
                cy={valueSector.cy}
                innerRadius={valueSector.innerRadius}
                outerRadius={valueSector.outerRadius}
                value={1}
                min={0}
                max={1}
                startAngle={valueSector.startAngle}
                endAngle={needleAngle}
              />
            )}
          </Layer>
        );
      }}
    </JavascriptAnimate>
  );
}

// ─── Defaults ────────────────────────────────────────────────────────────────

export const defaultGaugeProps = {
  animationBegin: 400,
  animationDuration: 1500,
  animationEasing: 'ease',
  cx: '50%',
  cy: '50%',
  endAngle: 0,
  fill: '#808080',
  backgroundFill: '#e0e0e0',
  hide: false,
  innerRadius: '60%',
  isAnimationActive: 'auto',
  max: 100,
  min: 0,
  name: undefined,
  outerRadius: '80%',
  rootTabIndex: 0,
  startAngle: 180,
  stroke: 'none',
  tickCount: undefined,
  tickLine: undefined,
  tickLabels: undefined,
  value: 0,
  zIndex: DefaultZIndexes.area,
} as const satisfies Partial<Props>;

type PropsWithResolvedDefaults = RequiresDefaultProps<Props, typeof defaultGaugeProps>;

// ─── GaugeImpl ───────────────────────────────────────────────────────────────

function GaugeImpl(props: WithIdRequired<PropsWithResolvedDefaults>) {
  const { id, ...propsWithoutId } = props;
  const { hide, className, rootTabIndex, needle, tickCount, tickLine, tickLabels } = props;

  const sectors = useAppSelector(state => selectGaugeSectors(state, id));
  const previousSectorsRef = useRef<ReadonlyArray<GaugeSectorDataItem> | null>(null);

  const layerClass = clsx('recharts-gauge', className);

  if (hide || sectors == null) {
    previousSectorsRef.current = null;
    return <Layer tabIndex={rootTabIndex} className={layerClass} />;
  }

  return (
    <ZIndexLayer zIndex={props.zIndex}>
      <SetGaugeTooltipEntrySettings sectors={sectors} fill={props.fill} name={props.name} hide={props.hide} id={id} />
      <Layer tabIndex={rootTabIndex} className={layerClass}>
        <SectorsWithAnimation
          props={{ ...propsWithoutId, sectors }}
          previousSectorsRef={previousSectorsRef}
          id={id}
          needle={needle}
          tickCount={tickCount}
          tickLine={tickLine}
          tickLabels={tickLabels}
        />
      </Layer>
    </ZIndexLayer>
  );
}

// ─── Gauge (public export) ───────────────────────────────────────────────────

/**
 * @consumes PolarChartContext
 */
function GaugeFn(outsideProps: Props) {
  const props: PropsWithResolvedDefaults = resolveDefaultProps(outsideProps, defaultGaugeProps);
  const { id: externalId, ...propsWithoutId } = props;
  const presentationProps: GaugePresentationProps | null = svgPropertiesNoEvents(propsWithoutId);

  return (
    <RegisterGraphicalItemId id={externalId} type="gauge">
      {id => (
        <>
          <SetPolarGraphicalItem
            type="gauge"
            id={id}
            data={undefined}
            dataKey={undefined}
            hide={propsWithoutId.hide}
            angleAxisId={0}
            radiusAxisId={0}
            name={propsWithoutId.name}
            fill={propsWithoutId.fill}
            backgroundFill={propsWithoutId.backgroundFill}
            cx={propsWithoutId.cx}
            cy={propsWithoutId.cy}
            startAngle={propsWithoutId.startAngle}
            endAngle={propsWithoutId.endAngle}
            innerRadius={propsWithoutId.innerRadius}
            outerRadius={propsWithoutId.outerRadius}
            cornerRadius={propsWithoutId.cornerRadius}
            presentationProps={presentationProps}
            maxRadius={props.maxRadius}
            value={propsWithoutId.value ?? 0}
            min={propsWithoutId.min ?? 0}
            max={propsWithoutId.max ?? 100}
            tickCount={propsWithoutId.tickCount}
            tickLine={propsWithoutId.tickLine}
            tickLabels={propsWithoutId.tickLabels}
          />
          <SetGaugePayloadLegend id={id} fill={propsWithoutId.fill} name={propsWithoutId.name} value={propsWithoutId.value ?? 0} />
          <GaugeImpl {...propsWithoutId} id={id} />
        </>
      )}
    </RegisterGraphicalItemId>
  );
}

export const Gauge = GaugeFn as {
  <DataPointType = any>(outsideProps: Props<DataPointType>): ReactElement;
  (outsideProps: Props<any>): ReactElement;
};
// @ts-expect-error we need to set the displayName for debugging purposes
Gauge.displayName = 'Gauge';
