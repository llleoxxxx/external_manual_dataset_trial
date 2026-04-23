import { createSelector } from 'reselect';
import { computeGaugeSectors, GaugeSectorDataItem } from '../../polar/Gauge';
import { RechartsRootState } from '../store';
import { ChartOffsetInternal } from '../../util/types';
import { selectChartOffsetInternal } from './selectChartOffsetInternal';
import { selectUnfilteredPolarItems } from './polarSelectors';
import { GaugeSettings } from '../types/GaugeSettings';
import { GraphicalItemId } from '../graphicalItemsSlice';

const pickId = (_state: RechartsRootState, id: GraphicalItemId): GraphicalItemId => id;

const selectSynchronisedGaugeSettings: (state: RechartsRootState, id: GraphicalItemId) => GaugeSettings | undefined =
  createSelector([selectUnfilteredPolarItems, pickId], (graphicalItems, id) =>
    graphicalItems.filter(item => item.type === 'gauge').find(item => item.id === id),
  );

export const selectGaugeSectors: (
  state: RechartsRootState,
  id: GraphicalItemId,
) => ReadonlyArray<GaugeSectorDataItem> | undefined = createSelector(
  [selectSynchronisedGaugeSettings, selectChartOffsetInternal],
  (
    gaugeSettings: GaugeSettings | undefined,
    offset: ChartOffsetInternal,
  ): ReadonlyArray<GaugeSectorDataItem> | undefined => {
    if (gaugeSettings == null) {
      return undefined;
    }
    return computeGaugeSectors({
      offset,
      gaugeSettings,
    });
  },
);
