import React, { useMemo, useState } from 'react';
import { PanelProps, dateTimeFormat } from '@grafana/data';
import { css } from '@emotion/css';
import { useStyles2, useTheme2 } from '@grafana/ui';
import { SimpleOptions } from '../types';
import { DataPoint, computeStats, extractSeries, formatValue } from '../utils';
import { analyzeSeries } from '../forecast';
import { computeLayout } from '../layout';
import { LiveStatus, toDataPoints, useLiveData } from '../live';
import { Chart } from './Chart';

interface Props extends PanelProps<SimpleOptions> {}

type View = 'chart' | 'table';

const getStyles = () => ({
  wrapper: css`
    display: flex;
    flex-direction: column;
    overflow: hidden;
  `,
  nameBanner: css`
    flex-shrink: 0;
    text-align: center;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  `,
  row: css`
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 10px;
    white-space: nowrap;
    overflow: hidden;
  `,
  ellipsis: css`
    overflow: hidden;
    text-overflow: ellipsis;
  `,
  toggle: css`
    cursor: pointer;
    border: 1px solid currentColor;
    background: transparent;
    color: inherit;
    font-family: inherit;
    padding: 0 8px;
    margin-right: 4px;
    border-radius: 3px;
  `,
  table: css`
    width: 100%;
    border-collapse: collapse;
    th,
    td {
      text-align: left;
      padding: 2px 10px;
    }
  `,
});

const formatTimeStamp = (time?: number) =>
  time === undefined || Number.isNaN(time) ? 'no time' : dateTimeFormat(time, { format: 'YYYY-MM-DD HH:mm:ss' });

const STATUS_TEXT: Record<LiveStatus, string> = {
  off: 'Live off',
  connecting: 'Connecting…',
  open: 'Live: connected',
  reconnecting: 'Reconnecting…',
  error: 'Connection error',
};

export const SimplePanel: React.FC<Props> = ({ options, data, width, height }) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const [view, setView] = useState<View>('chart');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const live = useLiveData(options.liveMode, options.wsUrl, options.liveBufferSize);
  const series = useMemo(() => extractSeries(data.series, options.seriesIndex), [data.series, options.seriesIndex]);
  const points: DataPoint[] = useMemo(
    () => (options.liveMode ? toDataPoints(live.points) : (series?.points ?? [])),
    [options.liveMode, live.points, series]
  );
  const seriesName = options.liveMode ? 'Live value' : (series?.name ?? 'Value');
  const stats = useMemo(() => computeStats(points.map((p) => p.value)), [points]);
  const analysis = useMemo(
    () =>
      options.showForecast
        ? analyzeSeries(
            points.map((p) => p.value),
            options.forecastHorizon,
            options.anomalySensitivity
          )
        : null,
    [points, options.showForecast, options.forecastHorizon, options.anomalySensitivity]
  );
  const anomalies = useMemo(
    () => new Map((analysis?.anomalies ?? []).map((a) => [a.index, a.expected] as [number, number])),
    [analysis]
  );

  const hasData = points.length > 0 && stats !== null;
  const layout = computeLayout({
    width,
    height,
    fontSize: options.fontSize,
    hasSubtitle: Boolean(options.subtitle),
    showStats: options.showStats,
    showInsight: options.showForecast && options.showInsight && analysis !== null,
    hasData,
  });
  const fontSize = layout.fontSize;

  const accent = theme.visualization.getColorByName(options.accentColor);
  const highlight = theme.visualization.getColorByName('orange');
  const anomalyColor = theme.visualization.getColorByName('red');
  const selected = selectedIndex !== null && selectedIndex < points.length ? points[selectedIndex] : null;
  const toggleSelect = (index: number) => setSelectedIndex((current) => (current === index ? null : index));
  const statusColor =
    live.status === 'open'
      ? theme.visualization.getColorByName('green')
      : live.status === 'error' || live.status === 'reconnecting'
        ? anomalyColor
        : theme.colors.text.secondary;

  let emptyText = 'No data';
  if (options.liveMode) {
    emptyText = live.status === 'open' ? 'Waiting for live data…' : `${STATUS_TEXT[live.status]} (${options.wsUrl})`;
  } else if (data.series.length > 0 && !series) {
    emptyText = 'No numeric field in the selected series';
  }

  const liveBadge = options.liveMode && (
    <span data-testid="live-status" style={{ color: statusColor }} title={live.error ?? STATUS_TEXT[live.status]}>
      ● {STATUS_TEXT[live.status]}
    </span>
  );

  return (
    <div
      className={styles.wrapper}
      style={{ width, height, color: theme.colors.text.primary, fontFamily: theme.typography.fontFamily }}
      data-size={layout.sizeClass}
      data-testid="simple-panel"
    >
      <div
        className={styles.nameBanner}
        style={{ height: layout.bannerHeight, fontSize: layout.bannerFontSize }}
        data-testid="simple-panel-author"
      >
        Developed by Kamil Postaağası, Fall 2026
      </div>

      {layout.subtitleHeight > 0 && (
        <div
          className={styles.row}
          style={{ height: layout.subtitleHeight, fontSize, color: theme.colors.text.secondary }}
          data-testid="simple-panel-subtitle"
        >
          <span className={styles.ellipsis}>{options.subtitle}</span>
          {!hasData && liveBadge}
        </div>
      )}

      {!hasData && (
        <div
          className={styles.row}
          style={{ height: layout.bodyHeight, fontSize, justifyContent: 'center', whiteSpace: 'normal' }}
          data-testid="simple-panel-empty"
        >
          {emptyText}
        </div>
      )}

      {hasData && stats && (
        <>
          {layout.statsMode !== 'hidden' && (
            <div
              className={styles.row}
              style={{ height: layout.statsHeight, fontSize }}
              data-testid="simple-panel-stats"
            >
              {layout.statsMode === 'full' ? (
                <>
                  <span data-testid="stat-last">Last: {formatValue(stats.last)}</span>
                  <span data-testid="stat-min">Min: {formatValue(stats.min)}</span>
                  <span data-testid="stat-max">Max: {formatValue(stats.max)}</span>
                  <span data-testid="stat-avg">Avg: {formatValue(stats.avg)}</span>
                </>
              ) : (
                <>
                  <span data-testid="stat-last">{formatValue(stats.last)}</span>
                  <span data-testid="stat-range">
                    {formatValue(stats.min)} to {formatValue(stats.max)}
                  </span>
                </>
              )}
            </div>
          )}

          {layout.toolbarHeight > 0 && (
            <div className={styles.row} style={{ height: layout.toolbarHeight, fontSize }}>
              <span>
                <button
                  type="button"
                  className={styles.toggle}
                  style={{ fontWeight: view === 'chart' ? 700 : 400, fontSize }}
                  aria-pressed={view === 'chart'}
                  onClick={() => setView('chart')}
                >
                  Chart
                </button>
                <button
                  type="button"
                  className={styles.toggle}
                  style={{ fontWeight: view === 'table' ? 700 : 400, fontSize }}
                  aria-pressed={view === 'table'}
                  onClick={() => setView('table')}
                >
                  Table
                </button>
              </span>
              {liveBadge}
              {options.showSeriesCount && (
                <span data-testid="simple-panel-series-counter">Number of series: {data.series.length}</span>
              )}
            </div>
          )}

          {view === 'chart' || layout.toolbarHeight === 0 ? (
            <Chart
              points={points}
              chartType={options.chartType}
              color={accent}
              highlightColor={highlight}
              anomalyColor={anomalyColor}
              textColor={theme.colors.text.secondary}
              gridColor={theme.colors.border.weak}
              width={width}
              height={layout.bodyHeight}
              fontSize={fontSize}
              shapeSize={options.shapeSize}
              showGrid={options.showGrid}
              showAxisLabels={layout.showAxisLabels}
              forecast={analysis?.forecast ?? []}
              anomalies={anomalies}
              selectedIndex={selectedIndex}
              hoveredIndex={hoveredIndex}
              formatTime={formatTimeStamp}
              onHover={setHoveredIndex}
              onSelect={toggleSelect}
            />
          ) : (
            <div style={{ height: layout.bodyHeight, overflow: 'auto', fontSize }} data-testid="simple-panel-table">
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Time</th>
                    <th>{seriesName}</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr
                      key={p.index}
                      data-testid={`table-row-${p.index}`}
                      style={{
                        cursor: 'pointer',
                        color: anomalies.has(p.index) ? anomalyColor : undefined,
                        background: p.index === selectedIndex ? theme.colors.action.selected : 'transparent',
                      }}
                      onClick={() => toggleSelect(p.index)}
                    >
                      <td>{p.index + 1}</td>
                      <td>{formatTimeStamp(p.time)}</td>
                      <td>{formatValue(p.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {layout.insightHeight > 0 && analysis && (
            <div
              className={styles.row}
              style={{ height: layout.insightHeight, fontSize, color: theme.colors.text.secondary }}
              data-testid="simple-panel-insight"
              title={analysis.insight}
            >
              <span className={styles.ellipsis}>{analysis.insight}</span>
            </div>
          )}

          {layout.detailsHeight > 0 && (
            <div
              className={styles.row}
              style={{ height: layout.detailsHeight, fontSize }}
              data-testid="selected-details"
            >
              <span className={styles.ellipsis}>
                {selected
                  ? `Selected #${selected.index + 1}: ${formatValue(selected.value)} at ${formatTimeStamp(selected.time)}${
                      anomalies.has(selected.index)
                        ? ` (anomaly, expected ${formatValue(anomalies.get(selected.index) ?? 0)})`
                        : ''
                    }`
                  : 'Click a bar or point to see its details'}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
};
