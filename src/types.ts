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
};
