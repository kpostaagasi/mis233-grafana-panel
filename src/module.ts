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
    });
});
