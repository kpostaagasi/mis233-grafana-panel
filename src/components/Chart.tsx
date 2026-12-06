import React from 'react';
import { DataPoint, formatValue } from '../utils';
import { ChartType } from '../types';
import { ForecastPoint } from '../forecast';

interface ChartProps {
  points: DataPoint[];
  chartType: ChartType;
  color: string;
  highlightColor: string;
  anomalyColor: string;
  textColor: string;
  gridColor: string;
  width: number;
  height: number;
  fontSize: number;
  shapeSize: number;
  showGrid: boolean;
  showAxisLabels: boolean;
  forecast: ForecastPoint[];
  /** Expected value of each anomalous point, by point index. */
  anomalies: Map<number, number>;
  selectedIndex: number | null;
  hoveredIndex: number | null;
  formatTime: (time?: number) => string;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
}

export const Chart: React.FC<ChartProps> = (props) => {
  const { points, chartType, color, highlightColor, anomalyColor, textColor, gridColor, width, height } = props;
  const { fontSize, shapeSize, showGrid, showAxisLabels, forecast, anomalies } = props;
  const { selectedIndex, hoveredIndex, formatTime, onHover, onSelect } = props;

  const margin = { top: 8, right: 8, bottom: 6, left: showAxisLabels ? 48 : 6 };
  const innerW = Math.max(width - margin.left - margin.right, 10);
  const innerH = Math.max(height - margin.top - margin.bottom, 10);
  const slots = points.length + forecast.length;
  const slot = innerW / Math.max(slots, 1);

  const values = points.map((p) => p.value);
  let domainMin = Math.min(...values, ...forecast.map((f) => f.lower));
  let domainMax = Math.max(...values, ...forecast.map((f) => f.upper));
  if (chartType === 'bar') {
    domainMin = Math.min(domainMin, 0);
    domainMax = Math.max(domainMax, 0);
  }
  if (domainMin === domainMax) {
    domainMin -= 1;
    domainMax += 1;
  }
  const yOf = (v: number) => margin.top + innerH * (1 - (v - domainMin) / (domainMax - domainMin));
  const xOf = (i: number) => margin.left + (i + 0.5) * slot;

  const barWidth = Math.max(slot * Math.min(0.3 + shapeSize * 0.07, 1), 1);
  const radius = Math.max(Math.min(shapeSize * 0.6, slot / 2), 1.5);
  const baseline = yOf(Math.min(Math.max(0, domainMin), domainMax));
  const gridValues = [0, 0.5, 1].map((t) => domainMin + (domainMax - domainMin) * t);
  const shownIndex = hoveredIndex ?? selectedIndex;
  const tooltipPoint = hoveredIndex !== null ? points[hoveredIndex] : undefined;

  const colorOf = (i: number) => (i === selectedIndex ? highlightColor : anomalies.has(i) ? anomalyColor : color);
  const opacityOf = (i: number) => (i === hoveredIndex || i === selectedIndex ? 1 : 0.8);

  const last = points[points.length - 1];
  const bandTop = forecast.map((f) => `${xOf(points.length + f.step - 1)},${yOf(f.upper)}`);
  const bandBottom = forecast.map((f) => `${xOf(points.length + f.step - 1)},${yOf(f.lower)}`).reverse();
  const lastXY = last ? `${xOf(last.index)},${yOf(last.value)}` : '';
  const forecastLine = [lastXY, ...forecast.map((f) => `${xOf(points.length + f.step - 1)},${yOf(f.value)}`)].join(' ');

  const tooltipLeft = tooltipPoint ? Math.min(Math.max(xOf(tooltipPoint.index) + 10, 0), Math.max(width - 170, 0)) : 0;
  const tooltipTop = tooltipPoint ? Math.max(yOf(tooltipPoint.value) - 52, 0) : 0;

  return (
    <div style={{ position: 'relative', width, height }}>
      <svg width={width} height={height} role="img" aria-label="Series chart" data-testid="chart-svg">
        {gridValues.map((gv) => (
          <g key={gv}>
            {showGrid && (
              <line
                data-testid="chart-grid-line"
                x1={margin.left}
                x2={width - margin.right}
                y1={yOf(gv)}
                y2={yOf(gv)}
                stroke={gridColor}
                strokeDasharray="3 3"
              />
            )}
            {showAxisLabels && (
              <text
                x={margin.left - 6}
                y={yOf(gv)}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={fontSize - 2}
                fill={textColor}
              >
                {formatValue(gv)}
              </text>
            )}
          </g>
        ))}

        {forecast.length > 0 && last && (
          <g data-testid="chart-forecast">
            <polygon
              data-testid="chart-forecast-band"
              points={[lastXY, ...bandTop, ...bandBottom].join(' ')}
              fill={color}
              fillOpacity={0.15}
            />
            <polyline
              data-testid="chart-forecast-line"
              points={forecastLine}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeDasharray="5 4"
            />
          </g>
        )}

        {chartType === 'bar' &&
          points.map((p) => (
            <rect
              key={p.index}
              data-testid={`chart-bar-${p.index}`}
              x={xOf(p.index) - barWidth / 2}
              y={Math.min(yOf(p.value), baseline)}
              width={barWidth}
              height={Math.max(Math.abs(baseline - yOf(p.value)), 1)}
              fill={colorOf(p.index)}
              fillOpacity={opacityOf(p.index)}
            />
          ))}

        {chartType === 'line' && (
          <>
            <polyline
              data-testid="chart-line"
              fill="none"
              stroke={color}
              strokeWidth={2}
              points={points.map((p) => `${xOf(p.index)},${yOf(p.value)}`).join(' ')}
            />
            {points.map((p) => (
              <circle
                key={p.index}
                data-testid={`chart-point-${p.index}`}
                cx={xOf(p.index)}
                cy={yOf(p.value)}
                r={p.index === shownIndex ? radius + 2 : radius}
                fill={colorOf(p.index)}
              />
            ))}
          </>
        )}

        {points
          .filter((p) => anomalies.has(p.index))
          .map((p) => (
            <circle
              key={`anomaly-${p.index}`}
              data-testid={`chart-anomaly-${p.index}`}
              cx={xOf(p.index)}
              cy={yOf(p.value)}
              r={radius + 5}
              fill="none"
              stroke={anomalyColor}
              strokeWidth={2}
            />
          ))}

        {points.map((p) => (
          <rect
            key={p.index}
            data-testid={`chart-hit-${p.index}`}
            x={margin.left + p.index * slot}
            y={margin.top}
            width={slot}
            height={innerH}
            fill="transparent"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => onHover(p.index)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onSelect(p.index)}
          />
        ))}
      </svg>

      {tooltipPoint && (
        <div
          data-testid="chart-tooltip"
          style={{
            position: 'absolute',
            left: tooltipLeft,
            top: tooltipTop,
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(20, 20, 25, 0.92)',
            color: '#fff',
            fontSize,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <div>
            <strong>{formatValue(tooltipPoint.value)}</strong>
          </div>
          <div>{formatTime(tooltipPoint.time)}</div>
          {anomalies.has(tooltipPoint.index) && (
            <div style={{ color: anomalyColor }}>
              Anomaly, expected {formatValue(anomalies.get(tooltipPoint.index) ?? 0)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
