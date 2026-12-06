export type ChartType = 'bar' | 'line';

export interface SimpleOptions {
  subtitle: string;
  accentColor: string;
  fontSize: number;
  shapeSize: number;
  chartType: ChartType;
  seriesIndex: number;
  showStats: boolean;
  showGrid: boolean;
  showSeriesCount: boolean;
  showForecast: boolean;
  forecastHorizon: number;
  anomalySensitivity: number;
  showInsight: boolean;
  liveMode: boolean;
  wsUrl: string;
  liveBufferSize: number;
}

export const defaultOptions: SimpleOptions = {
  subtitle: 'Live query data',
  accentColor: 'blue',
  fontSize: 13,
  shapeSize: 6,
  chartType: 'bar',
  seriesIndex: 1,
  showStats: true,
  showGrid: true,
  showSeriesCount: false,
  showForecast: true,
  forecastHorizon: 10,
  anomalySensitivity: 3,
  showInsight: true,
  liveMode: false,
  wsUrl: 'ws://localhost:8765',
  liveBufferSize: 60,
};
