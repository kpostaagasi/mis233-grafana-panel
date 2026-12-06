import { PanelPlugin } from '@grafana/data';
import { SimpleOptions, defaultOptions } from './types';
import { SimplePanel } from './components/SimplePanel';

export const plugin = new PanelPlugin<SimpleOptions>(SimplePanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'subtitle',
      name: 'Subtitle',
      description: 'Text shown under the author banner',
      defaultValue: defaultOptions.subtitle,
      category: ['Appearance'],
    })
    .addColorPicker({
      path: 'accentColor',
      name: 'Accent color',
      description: 'Color of the bars, line and points',
      defaultValue: defaultOptions.accentColor,
      category: ['Appearance'],
    })
    .addSliderInput({
      path: 'fontSize',
      name: 'Font size',
      description: 'Size of the text, stats and axis labels',
      defaultValue: defaultOptions.fontSize,
      settings: { min: 9, max: 24, step: 1 },
      category: ['Appearance'],
    })
    .addSliderInput({
      path: 'shapeSize',
      name: 'Shape size',
      description: 'Bar width for bar charts, point radius for line charts',
      defaultValue: defaultOptions.shapeSize,
      settings: { min: 1, max: 10, step: 1 },
      category: ['Appearance'],
    })
    .addRadio({
      path: 'chartType',
      name: 'Chart type',
      defaultValue: defaultOptions.chartType,
      settings: {
        options: [
          { value: 'bar', label: 'Bars' },
          { value: 'line', label: 'Line' },
        ],
      },
      category: ['Chart'],
    })
    .addNumberInput({
      path: 'seriesIndex',
      name: 'Series number',
      description: 'Which query series to draw (1 = first)',
      defaultValue: defaultOptions.seriesIndex,
      settings: { min: 1, integer: true },
      category: ['Chart'],
    })
    .addBooleanSwitch({
      path: 'showGrid',
      name: 'Show grid',
      defaultValue: defaultOptions.showGrid,
      category: ['Chart'],
    })
    .addBooleanSwitch({
      path: 'showStats',
      name: 'Show summary stats',
      description: 'Last, min, max and average of the drawn series',
      defaultValue: defaultOptions.showStats,
      category: ['Chart'],
    })
    .addBooleanSwitch({
      path: 'showSeriesCount',
      name: 'Show series counter',
      defaultValue: defaultOptions.showSeriesCount,
      category: ['Chart'],
    })
    .addBooleanSwitch({
      path: 'showForecast',
      name: 'Forecast and anomaly detection',
      description: 'Fit a trend model in the browser, draw a forecast band and mark unusual points',
      defaultValue: defaultOptions.showForecast,
      category: ['Forecast'],
    })
    .addSliderInput({
      path: 'forecastHorizon',
      name: 'Forecast horizon',
      description: 'How many future points to forecast',
      defaultValue: defaultOptions.forecastHorizon,
      settings: { min: 1, max: 30, step: 1 },
      showIf: (config) => config.showForecast,
      category: ['Forecast'],
    })
    .addSliderInput({
      path: 'anomalySensitivity',
      name: 'Anomaly threshold',
      description:
        'A point is an anomaly when its error is larger than this many standard deviations (lower = more sensitive)',
      defaultValue: defaultOptions.anomalySensitivity,
      settings: { min: 1.5, max: 5, step: 0.5 },
      showIf: (config) => config.showForecast,
      category: ['Forecast'],
    })
    .addBooleanSwitch({
      path: 'showInsight',
      name: 'Show insight text',
      description: 'One-line summary of the trend, anomalies and forecast',
      defaultValue: defaultOptions.showInsight,
      showIf: (config) => config.showForecast,
      category: ['Forecast'],
    })
    .addBooleanSwitch({
      path: 'liveMode',
      name: 'Live WebSocket mode',
      description: 'Ignore the query and draw values streamed from a WebSocket server',
      defaultValue: defaultOptions.liveMode,
      category: ['Live data'],
    })
    .addTextInput({
      path: 'wsUrl',
      name: 'WebSocket URL',
      defaultValue: defaultOptions.wsUrl,
      showIf: (config) => config.liveMode,
      category: ['Live data'],
    })
    .addSliderInput({
      path: 'liveBufferSize',
      name: 'Points to keep',
      defaultValue: defaultOptions.liveBufferSize,
      settings: { min: 10, max: 300, step: 10 },
      showIf: (config) => config.liveMode,
      category: ['Live data'],
    });
});
