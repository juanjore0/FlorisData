import React from 'react';
import './Card.css';

const Card = ({
  children,
  title,
  subtitle,
  headerActions,
  footer,
  className = '',
  padding = 'medium',
  shadow = 'medium',
  hover = false,
  clickable = false,
  onClick,
  ...props
}) => {
  const baseClass = 'card';
  const classes = [
    baseClass,
    `card--padding-${padding}`,
    `card--shadow-${shadow}`,
    hover && 'card--hover',
    clickable && 'card--clickable',
    className
  ].filter(Boolean).join(' ');

  const hasHeader = title || subtitle || headerActions;

  return (
    <div 
      className={classes} 
      onClick={clickable ? onClick : undefined}
      {...props}
    >
      {hasHeader && (
        <div className="card__header">
          <div className="card__header-content">
            {title && <h3 className="card__title">{title}</h3>}
            {subtitle && <p className="card__subtitle">{subtitle}</p>}
          </div>
          {headerActions && (
            <div className="card__header-actions">
              {headerActions}
            </div>
          )}
        </div>
      )}
      
      <div className="card__content">
        {children}
      </div>
      
      {footer && (
        <div className="card__footer">
          {footer}
        </div>
      )}
    </div>
  );
};

// Componente MetricCard especializado para métricas del dashboard
const MetricCard = ({ 
  title, 
  value, 
  change, 
  changeType = 'neutral',
  icon, 
  color = 'blue',
  onClick,
  ...props 
}) => {
  return (
    <Card 
      className={`metric-card metric-card--${color}`}
      clickable={!!onClick}
      onClick={onClick}
      hover={!!onClick}
      {...props}
    >
      <div className="metric-card__content">
        <div className="metric-card__main">
          <div className="metric-card__info">
            <p className="metric-card__title">{title}</p>
            <p className="metric-card__value">{value}</p>
          </div>
          {icon && (
            <div className="metric-card__icon">
              {icon}
            </div>
          )}
        </div>
        
        {change !== undefined && (
          <div className={`metric-card__change metric-card__change--${changeType}`}>
            <span className="metric-card__change-indicator">
              {changeType === 'positive' && '↗️'}
              {changeType === 'negative' && '↘️'}
              {changeType === 'neutral' && '➡️'}
            </span>
            <span className="metric-card__change-value">{change}</span>
          </div>
        )}
      </div>
    </Card>
  );
};

// Componente ProductCard especializado
const ProductCard = ({ product, actions, onImageClick, ...props }) => {
  return (
    <Card className="product-card" {...props}>
      {product.imageUrl && (
        <div 
          className="product-card__image" 
          onClick={onImageClick}
          style={{ backgroundImage: `url(${product.imageUrl})` }}
        />
      )}
      
      <div className="product-card__info">
        <h4 className="product-card__name">{product.name}</h4>
        <p className="product-card__category">{product.category}</p>
        <p className="product-card__price">${product.price}</p>
        
        {product.description && (
          <p className="product-card__description">{product.description}</p>
        )}
        
        <div className="product-card__status">
          <span className={`status-badge status-badge--${product.status?.toLowerCase()}`}>
            {product.status}
          </span>
        </div>
      </div>
      
      {actions && (
        <div className="product-card__actions">
          {actions}
        </div>
      )}
    </Card>
  );
};

export default Card;
export { MetricCard, ProductCard };