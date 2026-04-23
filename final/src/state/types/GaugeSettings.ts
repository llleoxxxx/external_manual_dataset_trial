import { SVGProps } from 'react';
import { BasePolarGraphicalItemSettings } from '../graphicalItemsSlice';
import { SVGPropsNoEvents } from '../../util/svgPropertiesNoEvents';
import { WithoutId } from '../../util/useUniqueId';

export type TickLineProps = {
  /** Length of the tick line as percentage of outerRadius or absolute pixel value. @defaultValue '10%' */
  length?: number | string;
  /** Stroke color of the tick line. @defaultValue #666 */
  stroke?: string;
  /** Stroke width of the tick line. @defaultValue 1 */
  strokeWidth?: number;
};

export type TickLabelProps = {
  /** Font size of the tick label. @defaultValue 12 */
  fontSize?: number;
  /** Fill color of the tick label. @defaultValue #666 */
  fill?: string;
  /** Offset from the end of the tick line. @defaultValue 5 */
  offset?: number;
  /** A function to format the tick label value. */
  formatter?: (value: number, index: number) => string;
};

export type GaugePresentationProps = SVGPropsNoEvents<WithoutId<SVGProps<SVGPathElement>>>;

export interface GaugeSettings extends BasePolarGraphicalItemSettings {
  type: 'gauge';
  name: string | number | undefined;

  fill: string;
  backgroundFill: string;

  cx: number | string;
  cy: number | string;
  startAngle: number;
  endAngle: number;
  innerRadius: number | string;
  outerRadius: number | string;
  cornerRadius: number | string | undefined;
  maxRadius: number | undefined;

  value: number;
  min: number;
  max: number;

  tickCount: number | undefined;
  tickLine: boolean | TickLineProps | undefined;
  tickLabels: boolean | TickLabelProps | undefined;

  presentationProps: GaugePresentationProps | null;
}
