import React, { forwardRef } from 'react';
import './Input.css';

const Input = forwardRef(({
  label,
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
  type = 'text',
  size = 'medium',
  variant = 'outline',
  leftIcon,
  rightIcon,
  onLeftIconClick,
  onRightIconClick,
  multiline, // Extraído para evitar que se pase al DOM
  rows, // Extraído para evitar que se pase al input
  resize, // Extraído para evitar que se pase al input
  value,
  ...props
}, ref) => {
  // Si multiline es true, renderiza el componente Textarea
  if (multiline) {
    return (
      <Textarea
        label={label}
        error={error}
        helperText={helperText}
        required={required}
        disabled={disabled}
        className={className}
        rows={rows}
        resize={resize}
        ref={ref}
        {...props}
      />
    );
  }

  // Renderiza el input normal
  const baseClass = 'input-group';
  const inputClasses = [
    'input',
    `input--${size}`,
    `input--${variant}`,
    error && 'input--error',
    disabled && 'input--disabled',
    leftIcon && 'input--with-left-icon',
    rightIcon && 'input--with-right-icon'
  ].filter(Boolean).join(' ');

  const containerClasses = [
    baseClass,
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClasses}>
      {label && (
        <label className="input-label" htmlFor={props.id}>
          {label}
          {required && <span className="input-label__required">*</span>}
        </label>
      )}
      
      <div className="input-container">
        {leftIcon && (
          <button
            type="button"
            className="input-icon input-icon--left"
            onClick={onLeftIconClick}
            disabled={disabled}
            tabIndex={onLeftIconClick ? 0 : -1}
          >
            {leftIcon}
          </button>
        )}
        
        <input
          ref={ref}
          type={type}
          className={inputClasses}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={error ? `${props.id}-error` : helperText ? `${props.id}-helper` : undefined}
          value={value ?? ''}
          {...props}
        />
        
        {rightIcon && (
          <button
            type="button"
            className="input-icon input-icon--right"
            onClick={onRightIconClick}
            disabled={disabled}
            tabIndex={onRightIconClick ? 0 : -1}
          >
            {rightIcon}
          </button>
        )}
      </div>
      
      {error && (
        <p id={`${props.id}-error`} className="input-error">
          {error}
        </p>
      )}
      
      {helperText && !error && (
        <p id={`${props.id}-helper`} className="input-helper">
          {helperText}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

// Textarea component
const Textarea = forwardRef(({
  label,
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
  rows = 3,
  resize = 'vertical',
  ...props
}, ref) => {
  const containerClasses = [
    'input-group',
    className
  ].filter(Boolean).join(' ');

  const textareaClasses = [
    'textarea',
    error && 'textarea--error',
    disabled && 'textarea--disabled',
    `textarea--resize-${resize}`
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClasses}>
      {label && (
        <label className="input-label" htmlFor={props.id}>
          {label}
          {required && <span className="input-label__required">*</span>}
        </label>
      )}
      
      <textarea
        ref={ref}
        rows={rows}
        className={textareaClasses}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? `${props.id}-error` : helperText ? `${props.id}-helper` : undefined}
        {...props}
      />
      
      {error && (
        <p id={`${props.id}-error`} className="input-error">
          {error}
        </p>
      )}
      
      {helperText && !error && (
        <p id={`${props.id}-helper`} className="input-helper">
          {helperText}
        </p>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';

// Select component
const Select = forwardRef(({
  label,
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
  options = [],
  placeholder = 'Seleccionar...',
  ...props
}, ref) => {
  const containerClasses = [
    'input-group',
    className
  ].filter(Boolean).join(' ');

  const selectClasses = [
    'select',
    error && 'select--error',
    disabled && 'select--disabled'
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClasses}>
      {label && (
        <label className="input-label" htmlFor={props.id}>
          {label}
          {required && <span className="input-label__required">*</span>}
        </label>
      )}
      
      <div className="select-container">
        <select
          ref={ref}
          className={selectClasses}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={error ? `${props.id}-error` : helperText ? `${props.id}-helper` : undefined}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option, index) => (
            <option key={option.value || index} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="select-arrow">
          ▼
        </div>
      </div>
      
      {error && (
        <p id={`${props.id}-error`} className="input-error">
          {error}
        </p>
      )}
      
      {helperText && !error && (
        <p id={`${props.id}-helper`} className="input-helper">
          {helperText}
        </p>
      )}
    </div>
  );
});

Select.displayName = 'Select';

export default Input;
export { Textarea, Select };
