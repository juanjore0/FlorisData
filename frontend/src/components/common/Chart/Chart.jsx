import React from 'react';
import './Chart.css';

// Simple chart component - En una aplicación real usarías Chart.js, D3, o Recharts
const Chart = ({
  data = [],
  type = 'bar',
  title,
  className = '',
  height = '300px',
  colors = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
  showGrid = true,
  showLabels = true,
  ...props
}) => {
  const chartClasses = [
    'chart',
    `chart--${type}`,
    className
  ].filter(Boolean).join(' ');

  // Calcular valores para la visualización
  const maxValue = Math.max(...data.map(item => item.value));
  const minValue = Math.min(...data.map(item => item.value));

  const renderBarChart = () => {
    return (
      <div className="chart__bars" style={{ height }}>
        {data.map((item, index) => {
          const percentage = (item.value / maxValue) * 100;
          const color = colors[index % colors.length];
          
          return (
            <div key={item.label || index} className="chart__bar-container">
              <div className="chart__bar-wrapper">
                <div 
                  className="chart__bar"
                  style={{ 
                    height: `${percentage}%`,
                    backgroundColor: color 
                  }}
                  title={`${item.label}: ${item.value}`}
                />
                {showLabels && (
                  <div className="chart__bar-value">{item.value}</div>
                )}
              </div>
              <div className="chart__bar-label">{item.label}</div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderLineChart = () => {
    const points = data.map((item, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - ((item.value - minValue) / (maxValue - minValue)) * 100;
      return `${x},${y}`;
    }).join(' ');

    return (
      <div className="chart__line" style={{ height }}>
        <svg viewBox="0 0 100 100" className="chart__svg">
          {showGrid && (
            <g className="chart__grid">
              {[0, 20, 40, 60, 80, 100].map(y => (
                <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="#f3f4f6" strokeWidth="0.5" />
              ))}
            </g>
          )}
          <polyline
            points={points}
            fill="none"
            stroke={colors[0]}
            strokeWidth="2"
            className="chart__line-path"
          />
          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - ((item.value - minValue) / (maxValue - minValue)) * 100;
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="3"
                fill={colors[0]}
                className="chart__point"
              >
                <title>{`${item.label}: ${item.value}`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="chart__line-labels">
          {data.map((item, index) => (
            <span key={index} className="chart__line-label">
              {item.label}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const renderPieChart = () => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let currentAngle = 0;

    return (
      <div className="chart__pie" style={{ height }}>
        <svg viewBox="0 0 100 100" className="chart__svg">
          {data.map((item, index) => {
            const percentage = (item.value / total) * 100;
            const angle = (item.value / total) * 360;
            const startAngle = currentAngle;
            const endAngle = currentAngle + angle;
            
            currentAngle += angle;
            
            const largeArcFlag = angle > 180 ? 1 : 0;
            const x1 = 50 + 40 * Math.cos((startAngle - 90) * Math.PI / 180);
            const y1 = 50 + 40 * Math.sin((startAngle - 90) * Math.PI / 180);
            const x2 = 50 + 40 * Math.cos((endAngle - 90) * Math.PI / 180);
            const y2 = 50 + 40 * Math.sin((endAngle - 90) * Math.PI / 180);
            
            const pathData = [
              `M 50 50`,
              `L ${x1} ${y1}`,
              `A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2}`,
              'Z'
            ].join(' ');
            
            return (
              <path
                key={index}
                d={pathData}
                fill={colors[index % colors.length]}
                className="chart__pie-slice"
              >
                <title>{`${item.label}: ${item.value} (${percentage.toFixed(1)}%)`}</title>
              </path>
            );
          })}
        </svg>
        <div className="chart__pie-legend">
          {data.map((item, index) => (
            <div key={index} className="chart__legend-item">
              <div 
                className="chart__legend-color"
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span className="chart__legend-label">{item.label}</span>
              <span className="chart__legend-value">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderChart = () => {
    switch (type) {
      case 'line':
        return renderLineChart();
      case 'pie':
        return renderPieChart();
      default:
        return renderBarChart();
    }
  };

  if (!data || data.length === 0) {
    return (
      <div className={chartClasses} {...props}>
        {title && <h3 className="chart__title">{title}</h3>}
        <div className="chart__empty" style={{ height }}>
          <p>No hay datos para mostrar</p>
        </div>
      </div>
    );
  }

  return (
    <div className={chartClasses} {...props}>
      {title && <h3 className="chart__title">{title}</h3>}
      {renderChart()}
    </div>
  );
};

export default Chart;