import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  DataFrame,
  FieldType,
  LoadingState,
  PanelData,
  PanelProps,
  getDefaultTimeRange,
  toDataFrame,
} from '@grafana/data';
import { SimplePanel } from './SimplePanel';
import { SimpleOptions, defaultOptions } from '../types';

const NAME = 'Developed by Kamil Postaağası, Fall 2026';

const makeData = (series: DataFrame[]): PanelData => ({
  series,
  state: LoadingState.Done,
  timeRange: getDefaultTimeRange(),
});

const numbers = toDataFrame({
  fields: [
    { name: 'time', type: FieldType.time, values: [1609459200000, 1609462800000, 1609466400000, 1609470000000] },
    { name: 'value', type: FieldType.number, values: [10, 20, 5, 25] },
  ],
});

const renderPanel = (options: Partial<SimpleOptions> = {}, series = [numbers]) => {
  const props = {
    options: { ...defaultOptions, ...options },
    data: makeData(series),
    width: 600,
    height: 400,
  } as unknown as PanelProps<SimpleOptions>;
  return render(<SimplePanel {...props} />);
};

describe('SimplePanel name banner', () => {
  it('shows the author name with data', () => {
    renderPanel();
    expect(screen.getByTestId('simple-panel-author')).toHaveTextContent(NAME);
  });

  it('shows the author name when there is no data', () => {
    renderPanel({}, []);
    expect(screen.getByTestId('simple-panel-author')).toHaveTextContent(NAME);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('keeps the author name whatever the options are', () => {
    renderPanel({ subtitle: '', showStats: false, showGrid: false, chartType: 'line', fontSize: 9 });
    expect(screen.getByTestId('simple-panel-author')).toHaveTextContent(NAME);
  });
});

describe('SimplePanel real data', () => {
  it('shows the stats calculated from the query data', () => {
    renderPanel();
    expect(screen.getByTestId('stat-last')).toHaveTextContent('Last: 25');
    expect(screen.getByTestId('stat-min')).toHaveTextContent('Min: 5');
    expect(screen.getByTestId('stat-max')).toHaveTextContent('Max: 25');
    expect(screen.getByTestId('stat-avg')).toHaveTextContent('Avg: 15');
  });

  it('draws one bar per data point', () => {
    renderPanel();
    expect(screen.getAllByTestId(/^chart-bar-/)).toHaveLength(4);
  });

  it('explains when the series has no numeric field', () => {
    const textOnly = toDataFrame({ fields: [{ name: 'label', type: FieldType.string, values: ['a'] }] });
    renderPanel({}, [textOnly]);
    expect(screen.getByText('No numeric field in the selected series')).toBeInTheDocument();
  });
});

describe('SimplePanel options', () => {
  it('shows the subtitle and hides it when empty', () => {
    const { unmount } = renderPanel({ subtitle: 'My subtitle' });
    expect(screen.getByTestId('simple-panel-subtitle')).toHaveTextContent('My subtitle');
    unmount();
    renderPanel({ subtitle: '' });
    expect(screen.queryByTestId('simple-panel-subtitle')).not.toBeInTheDocument();
  });

  it('hides the stats when showStats is off', () => {
    renderPanel({ showStats: false });
    expect(screen.queryByTestId('simple-panel-stats')).not.toBeInTheDocument();
  });

  it('hides the grid lines when showGrid is off', () => {
    const { unmount } = renderPanel({ showGrid: true });
    expect(screen.getAllByTestId('chart-grid-line').length).toBeGreaterThan(0);
    unmount();
    renderPanel({ showGrid: false });
    expect(screen.queryByTestId('chart-grid-line')).not.toBeInTheDocument();
  });

  it('switches between bars and a line', () => {
    const { unmount } = renderPanel({ chartType: 'bar' });
    expect(screen.queryByTestId('chart-line')).not.toBeInTheDocument();
    unmount();
    renderPanel({ chartType: 'line' });
    expect(screen.getByTestId('chart-line')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^chart-point-/)).toHaveLength(4);
    expect(screen.queryByTestId('chart-bar-0')).not.toBeInTheDocument();
  });

  it('applies the accent color to the bars', () => {
    renderPanel({ accentColor: '#ff0000' });
    expect(screen.getByTestId('chart-bar-0')).toHaveAttribute('fill', '#ff0000');
  });

  it('applies the font size to the stats', () => {
    renderPanel({ fontSize: 20 });
    expect(screen.getByTestId('simple-panel-stats')).toHaveStyle({ fontSize: '20px' });
  });

  it('changes the bar width with the shape size', () => {
    const { unmount } = renderPanel({ shapeSize: 1 });
    const thin = Number(screen.getByTestId('chart-bar-0').getAttribute('width'));
    unmount();
    renderPanel({ shapeSize: 10 });
    const wide = Number(screen.getByTestId('chart-bar-0').getAttribute('width'));
    expect(wide).toBeGreaterThan(thin);
  });

  it('draws the selected series number', () => {
    const second = toDataFrame({ fields: [{ name: 'value', type: FieldType.number, values: [100, 200] }] });
    renderPanel({ seriesIndex: 2 }, [numbers, second]);
    expect(screen.getAllByTestId(/^chart-bar-/)).toHaveLength(2);
    expect(screen.getByTestId('stat-max')).toHaveTextContent('Max: 200');
  });

  it('shows the series counter only when enabled', () => {
    const { unmount } = renderPanel({ showSeriesCount: false });
    expect(screen.queryByTestId('simple-panel-series-counter')).not.toBeInTheDocument();
    unmount();
    renderPanel({ showSeriesCount: true });
    expect(screen.getByTestId('simple-panel-series-counter')).toHaveTextContent('Number of series: 1');
  });
});

describe('SimplePanel interactivity', () => {
  it('shows a tooltip with the value and time on hover and hides it on leave', () => {
    renderPanel();
    expect(screen.queryByTestId('chart-tooltip')).not.toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByTestId('chart-hit-1'));
    const tooltip = screen.getByTestId('chart-tooltip');
    expect(tooltip).toHaveTextContent('20');
    expect(tooltip).toHaveTextContent('2021-01-01 01:00:00');
    fireEvent.mouseLeave(screen.getByTestId('chart-hit-1'));
    expect(screen.queryByTestId('chart-tooltip')).not.toBeInTheDocument();
  });

  it('highlights a clicked bar, shows its details and unselects on a second click', () => {
    renderPanel({ accentColor: '#0000ff' });
    expect(screen.getByTestId('selected-details')).toHaveTextContent('Click a bar or point');
    fireEvent.click(screen.getByTestId('chart-hit-2'));
    expect(screen.getByTestId('selected-details')).toHaveTextContent('Selected #3: 5 at 2021-01-01 02:00:00');
    expect(screen.getByTestId('chart-bar-2')).not.toHaveAttribute('fill', '#0000ff');
    expect(screen.getByTestId('chart-bar-1')).toHaveAttribute('fill', '#0000ff');
    fireEvent.click(screen.getByTestId('chart-hit-2'));
    expect(screen.getByTestId('selected-details')).toHaveTextContent('Click a bar or point');
    expect(screen.getByTestId('chart-bar-2')).toHaveAttribute('fill', '#0000ff');
  });

  it('works on the line chart too', () => {
    renderPanel({ chartType: 'line' });
    fireEvent.click(screen.getByTestId('chart-hit-3'));
    expect(screen.getByTestId('selected-details')).toHaveTextContent('Selected #4: 25');
  });

  it('toggles between the chart and the table view and keeps the selection', () => {
    renderPanel();
    fireEvent.click(screen.getByTestId('chart-hit-0'));
    fireEvent.click(screen.getByRole('button', { name: 'Table' }));
    expect(screen.queryByTestId('chart-svg')).not.toBeInTheDocument();
    expect(screen.getByTestId('simple-panel-table')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^table-row-/)).toHaveLength(4);
    fireEvent.click(screen.getByTestId('table-row-3'));
    expect(screen.getByTestId('selected-details')).toHaveTextContent('Selected #4: 25');
    fireEvent.click(screen.getByRole('button', { name: 'Chart' }));
    expect(screen.getByTestId('chart-svg')).toBeInTheDocument();
    expect(screen.getByTestId('simple-panel-author')).toHaveTextContent(NAME);
  });
});
