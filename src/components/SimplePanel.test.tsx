import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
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

const renderPanel = (options: Partial<SimpleOptions> = {}, series = [numbers], width = 600, height = 400) => {
  const props = {
    options: { ...defaultOptions, ...options },
    data: makeData(series),
    width,
    height,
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

const longSeries = (spikeAt?: number) => {
  const values = Array.from({ length: 30 }, (_, i) => 20 + i * 0.5 + ((i * 7) % 5) * 0.2);
  if (spikeAt !== undefined) {
    values[spikeAt] += 40;
  }
  return toDataFrame({
    fields: [
      { name: 'time', type: FieldType.time, values: values.map((_, i) => 1609459200000 + i * 60000) },
      { name: 'value', type: FieldType.number, values },
    ],
  });
};

describe('SimplePanel forecast and anomalies', () => {
  it('draws a forecast band and an insight line', () => {
    renderPanel({ forecastHorizon: 5 }, [longSeries()]);
    expect(screen.getByTestId('chart-forecast-band')).toBeInTheDocument();
    expect(screen.getByTestId('chart-forecast-line').getAttribute('points')!.split(' ')).toHaveLength(6);
    expect(screen.getByTestId('simple-panel-insight')).toHaveTextContent(/Trend: rising.*Next 5: about/);
  });

  it('marks a spike as an anomaly and explains it in the tooltip', () => {
    renderPanel({}, [longSeries(20)]);
    expect(screen.getByTestId('chart-anomaly-20')).toBeInTheDocument();
    expect(screen.getByTestId('simple-panel-insight')).toHaveTextContent('1 anomaly, latest #21');
    fireEvent.mouseEnter(screen.getByTestId('chart-hit-20'));
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Anomaly, expected');
  });

  it('turns the forecast off with the option', () => {
    renderPanel({ showForecast: false }, [longSeries(20)]);
    expect(screen.queryByTestId('chart-forecast')).not.toBeInTheDocument();
    expect(screen.queryByTestId('chart-anomaly-20')).not.toBeInTheDocument();
    expect(screen.queryByTestId('simple-panel-insight')).not.toBeInTheDocument();
  });

  it('hides only the insight text when showInsight is off', () => {
    renderPanel({ showInsight: false }, [longSeries()]);
    expect(screen.getByTestId('chart-forecast-band')).toBeInTheDocument();
    expect(screen.queryByTestId('simple-panel-insight')).not.toBeInTheDocument();
  });
});

describe('SimplePanel responsive layout', () => {
  it('keeps the banner and the chart on a tiny panel and hides the rest', () => {
    renderPanel({}, [longSeries()], 180, 120);
    expect(screen.getByTestId('simple-panel')).toHaveAttribute('data-size', 'tiny');
    expect(screen.getByTestId('simple-panel-author')).toHaveTextContent(NAME);
    expect(screen.getByTestId('chart-svg')).toBeInTheDocument();
    expect(screen.queryByTestId('simple-panel-stats')).not.toBeInTheDocument();
    expect(screen.queryByTestId('simple-panel-subtitle')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Table' })).not.toBeInTheDocument();
  });

  it('uses compact stats and a smaller font on a medium panel', () => {
    renderPanel({ fontSize: 20 }, [numbers], 400, 300);
    expect(screen.getByTestId('simple-panel')).toHaveAttribute('data-size', 'compact');
    expect(screen.getByTestId('stat-range')).toHaveTextContent('5 to 25');
    expect(screen.queryByTestId('stat-avg')).not.toBeInTheDocument();
    expect(screen.getByTestId('simple-panel-stats')).toHaveStyle({ fontSize: '17px' });
  });

  it('does not crash on a very small panel', () => {
    renderPanel({}, [numbers], 40, 20);
    expect(screen.getByTestId('simple-panel-author')).toHaveTextContent(NAME);
  });
});

class MockWebSocket {
  static instances: MockWebSocket[] = [];
  url: string;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: (() => void) | null = null;
  closed = false;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }
  close() {
    this.closed = true;
  }
  open() {
    act(() => this.onopen?.());
  }
  send(data: unknown) {
    act(() => this.onmessage?.({ data }));
  }
  drop() {
    act(() => {
      this.onerror?.();
      this.onclose?.();
    });
  }
}

describe('SimplePanel live WebSocket mode', () => {
  const realWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    MockWebSocket.instances = [];
    (globalThis as unknown as { WebSocket: unknown }).WebSocket = MockWebSocket;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    (globalThis as unknown as { WebSocket: unknown }).WebSocket = realWebSocket;
  });

  it('connects to the configured URL and shows the status', () => {
    renderPanel({ liveMode: true, wsUrl: 'ws://example.test:1234' }, []);
    expect(MockWebSocket.instances).toHaveLength(1);
    expect(MockWebSocket.instances[0].url).toBe('ws://example.test:1234');
    expect(screen.getByTestId('simple-panel-empty')).toHaveTextContent('Connecting');
    MockWebSocket.instances[0].open();
    expect(screen.getByTestId('simple-panel-empty')).toHaveTextContent('Waiting for live data');
  });

  it('draws streamed points, ignores bad messages and keeps the buffer size', () => {
    renderPanel({ liveMode: true, liveBufferSize: 3 }, []);
    const socket = MockWebSocket.instances[0];
    socket.open();
    socket.send(JSON.stringify({ time: 1609459200000, value: 10 }));
    socket.send('garbage');
    socket.send(JSON.stringify({ time: 1609459201000, value: 20 }));
    socket.send(JSON.stringify({ time: 1609459202000, value: 30 }));
    socket.send(JSON.stringify({ time: 1609459203000, value: 40 }));
    expect(screen.getAllByTestId(/^chart-bar-/)).toHaveLength(3);
    expect(screen.getByTestId('stat-last')).toHaveTextContent('Last: 40');
    expect(screen.getByTestId('stat-min')).toHaveTextContent('Min: 20');
    expect(screen.getByTestId('live-status')).toHaveTextContent('Live: connected');
    expect(screen.getByTestId('simple-panel-author')).toHaveTextContent(NAME);
  });

  it('reconnects after the connection drops', () => {
    renderPanel({ liveMode: true }, []);
    MockWebSocket.instances[0].open();
    MockWebSocket.instances[0].drop();
    expect(screen.getByTestId('simple-panel-empty')).toHaveTextContent('Reconnecting');
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(MockWebSocket.instances).toHaveLength(2);
    MockWebSocket.instances[1].open();
    expect(screen.getByTestId('simple-panel-empty')).toHaveTextContent('Waiting for live data');
  });

  it('closes the socket when live mode is turned off', () => {
    const { unmount } = renderPanel({ liveMode: true }, []);
    unmount();
    expect(MockWebSocket.instances[0].closed).toBe(true);
    act(() => {
      jest.advanceTimersByTime(20000);
    });
    expect(MockWebSocket.instances).toHaveLength(1);
  });

  it('does not open a socket when live mode is off', () => {
    renderPanel({ liveMode: false });
    expect(MockWebSocket.instances).toHaveLength(0);
  });
});
