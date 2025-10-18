import React from 'react';
import './Form.css';

const Form = ({
  children,
  onSubmit,
  className = '',
  layout = 'vertical',
  gap = 'medium',
  ...props
}) => {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(e);
  };

  const formClasses = [
    'form',
    `form--${layout}`,
    `form--gap-${gap}`,
    className
  ].filter(Boolean).join(' ');

  return (
    <form className={formClasses} onSubmit={handleSubmit} {...props}>
      {children}
    </form>
  );
};

const FormGroup = ({ children, className = '', ...props }) => {
  const groupClasses = [
    'form-group',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={groupClasses} {...props}>
      {children}
    </div>
  );
};

const FormRow = ({ children, className = '', columns, ...props }) => {
  const rowClasses = [
    'form-row',
    columns && `form-row--columns-${columns}`,
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={rowClasses} {...props}>
      {children}
    </div>
  );
};

const FormSection = ({ title, children, className = '', ...props }) => {
  const sectionClasses = [
    'form-section',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={sectionClasses} {...props}>
      {title && <h3 className="form-section__title">{title}</h3>}
      <div className="form-section__content">
        {children}
      </div>
    </div>
  );
};

export default Form;
export { FormGroup, FormRow, FormSection };