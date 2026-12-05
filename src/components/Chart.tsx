import React from 'react';
import { DataPoint, formatValue } from '../utils';
import { ChartType } from '../types';

interface ChartProps {
  points: DataPoint[];
  chartType: ChartType;
  color: string;
  highlightColor: string;
  textColor: string;
  gridColor: string;
  width: number;
  height: number;
  fontSize: number;
  shapeSize: number;
  showGrid: boolean;
  selectedIndex: number | null;
  hoveredIndex: number | null;
  formatTime: (time?: number) => string;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
}

const MARGIN = { top: 10, right: 12, bottom: 8, left: 48 };

export const Chart: React.FC<ChartProps> = (props) => {
  const { points, chartType, color, highlightColor, textColor, gridColor, width, height, fontSize, shapeSize } = props;
  const { showGrid, selectedIndex, hoveredIndex, formatTime, onHover, onSelect } = props;

  const innerW = Math.max(width - MARGIN.left - MARGIN.right, 10);
  const innerH = Math.max(height - MARGIN.top - MARGIN.bottom, 10);
  const slot = innerW / points.length;

  const values = points.map((p) => p.value);
  let domainMin = Math.min(...values);
  let domainMax = Math.max(...values);
  if (chartType === 'bar') {
    domainMin = Math.min(domainMin, 0);
    domainMax = Math.max(domainMax, 0);
  }
  if (domainMin === domainMax) {
    domainMin -= 1;
    domainMax += 1;
  }
  const yOf = (v: number) => MARGIN.top + innerH * (1 - (v - domainMin) / (domainMax - domainMin));
  const xOf = (i: number) => MARGIN.left + (i + 0.5) * slot;

  const barWidth = Math.max(slot * Math.min(0.3 + shapeSize * 0.07, 1), 1);
  const radius = Math.max(shapeSize * 0.6, 1.5);
  const baseline = yOf(Math.min(Math.max(0, domainMin), domainMax));
  const gridValues = [0, 0.5, 1].map((t) => domainMin + (domainMax - domainMin) * t);
  const shownIndex = hoveredIndex ?? selectedIndex;
  const tooltipPoint = hoveredIndex !== null ? points[hoveredIndex] : undefined;

  const colorOf = (i: number) => (i === selectedIndex ? highlightColor : color);
  const opacityOf = (i: number) => (i === hoveredIndex || i === selectedIndex ? 1 : 0.8);

  const tooltipLeft = tooltipPoint ? Math.min(Math.max(xOf(tooltipPoint.index) + 10, 0), Math.max(width - 150, 0)) : 0;
  const tooltipTop = tooltipPoint ? Math.max(yOf(tooltipPoint.value) - 44, 0) : 0;

  return (
    <div style={{ position: 'relative', width, height }}>
      <svg width={width} height={height} role="img" aria-label="Series chart" data-testid="chart-svg">
        {gridValues.map((gv) => (
          <g key={gv}>
            {showGrid && (
              <line
                data-testid="chart-grid-line"
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={yOf(gv)}
                y2={yOf(gv)}
                stroke={gridColor}
                strokeDasharray="3 3"
              />
            )}
            <text
              x={MARGIN.left - 6}
              y={yOf(gv)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={fontSize - 2}
              fill={textColor}
            >
              {formatValue(gv)}
            </text>
          </g>
        ))}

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

        {points.map((p) => (
          <rect
            key={p.index}
            data-testid={`chart-hit-${p.index}`}
            x={MARGIN.left + p.index * slot}
            y={MARGIN.top}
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
        </div>
      )}
    </div>
  );
};
