import React, { useMemo, useState } from 'react';
import { PanelProps, dateTimeFormat } from '@grafana/data';
import { css } from '@emotion/css';
import { useStyles2, useTheme2 } from '@grafana/ui';
import { SimpleOptions } from '../types';
import { computeStats, extractSeries, formatValue } from '../utils';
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
    text-align: center;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  `,
  row: css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 10px;
    white-space: nowrap;
    overflow: hidden;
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

export const SimplePanel: React.FC<Props> = ({ options, data, width, height }) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const [view, setView] = useState<View>('chart');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const series = useMemo(() => extractSeries(data.series, options.seriesIndex), [data.series, options.seriesIndex]);
  const points = useMemo(() => series?.points ?? [], [series]);
  const stats = useMemo(() => computeStats(points.map((p) => p.value)), [points]);

  const fontSize = options.fontSize;
  const bannerHeight = 34;
  const subtitleHeight = options.subtitle ? fontSize + 10 : 0;
  const statsHeight = options.showStats && stats ? fontSize + 14 : 0;
  const toolbarHeight = points.length > 0 ? 28 : 0;
  const detailsHeight = points.length > 0 ? fontSize + 12 : 0;
  const bodyHeight = Math.max(height - bannerHeight - subtitleHeight - statsHeight - toolbarHeight - detailsHeight, 20);

  const accent = theme.visualization.getColorByName(options.accentColor);
  const highlight = theme.visualization.getColorByName('orange');
  const selected = selectedIndex !== null && selectedIndex < points.length ? points[selectedIndex] : null;
  const toggleSelect = (index: number) => setSelectedIndex((current) => (current === index ? null : index));

  return (
    <div
      className={styles.wrapper}
      style={{ width, height, color: theme.colors.text.primary, fontFamily: theme.typography.fontFamily }}
    >
      <div
        className={styles.nameBanner}
        style={{ height: bannerHeight, fontSize: width < 300 ? 12 : 16 }}
        data-testid="simple-panel-author"
      >
        Developed by Kamil Postaağası, Fall 2026
      </div>

      {options.subtitle && (
        <div
          className={styles.row}
          style={{ height: subtitleHeight, fontSize, color: theme.colors.text.secondary }}
          data-testid="simple-panel-subtitle"
        >
          {options.subtitle}
        </div>
      )}

      {points.length === 0 && (
        <div className={styles.row} style={{ height: bodyHeight, fontSize, justifyContent: 'center' }}>
          {data.series.length > 0 && !series ? 'No numeric field in the selected series' : 'No data'}
        </div>
      )}

      {points.length > 0 && stats && (
        <>
          {options.showStats && (
            <div className={styles.row} style={{ height: statsHeight, fontSize }} data-testid="simple-panel-stats">
              <span data-testid="stat-last">Last: {formatValue(stats.last)}</span>
              <span data-testid="stat-min">Min: {formatValue(stats.min)}</span>
              <span data-testid="stat-max">Max: {formatValue(stats.max)}</span>
              <span data-testid="stat-avg">Avg: {formatValue(stats.avg)}</span>
            </div>
          )}

          <div className={styles.row} style={{ height: toolbarHeight, fontSize }}>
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
            {options.showSeriesCount && (
              <span data-testid="simple-panel-series-counter">Number of series: {data.series.length}</span>
            )}
          </div>

          {view === 'chart' ? (
            <Chart
              points={points}
              chartType={options.chartType}
              color={accent}
              highlightColor={highlight}
              textColor={theme.colors.text.secondary}
              gridColor={theme.colors.border.weak}
              width={width}
              height={bodyHeight}
              fontSize={fontSize}
              shapeSize={options.shapeSize}
              showGrid={options.showGrid}
              selectedIndex={selectedIndex}
              hoveredIndex={hoveredIndex}
              formatTime={formatTimeStamp}
              onHover={setHoveredIndex}
              onSelect={toggleSelect}
            />
          ) : (
            <div style={{ height: bodyHeight, overflow: 'auto', fontSize }} data-testid="simple-panel-table">
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Time</th>
                    <th>{series?.name ?? 'Value'}</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr
                      key={p.index}
                      data-testid={`table-row-${p.index}`}
                      style={{
                        cursor: 'pointer',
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

          <div className={styles.row} style={{ height: detailsHeight, fontSize }} data-testid="selected-details">
            {selected
              ? `Selected #${selected.index + 1}: ${formatValue(selected.value)} at ${formatTimeStamp(selected.time)}`
              : 'Click a bar or point to see its details'}
          </div>
        </>
      )}
    </div>
  );
};
