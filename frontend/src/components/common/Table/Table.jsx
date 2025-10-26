import React, { useState } from 'react';
import Button from '../Button';
import './Table.css';

const Table = ({
  columns,
  data,
  loading = false,
  emptyMessage = 'No hay datos disponibles',
  onRowClick,
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  actions,
  pagination,
  sortable = true,
  className = '',
  ...props
}) => {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const handleSort = (key) => {
    if (!sortable) return;
    
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // ⭐ ACTUALIZADO: Mejorar el ordenamiento con soporte para sortValue
  const sortedData = React.useMemo(() => {
    if (!sortConfig.key) return data;
    
    return [...data].sort((a, b) => {
      // Buscar la configuración de la columna
      const column = columns.find(col => col.key === sortConfig.key);
      
      // Obtener valores
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];
      
      // ⭐ Si la columna tiene sortValue, usarlo para obtener el valor de comparación
      if (column?.sortValue) {
        aValue = column.sortValue(aValue);
        bValue = column.sortValue(bValue);
      }
      
      // Manejar valores null/undefined
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;
      
      // Comparar valores
      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [data, sortConfig, columns]);

  const handleSelectAll = (checked) => {
    if (checked) {
      onSelectionChange?.(data.map(row => row.id));
    } else {
      onSelectionChange?.([]);
    }
  };

  const handleRowSelect = (rowId, checked) => {
    if (checked) {
      onSelectionChange?.([...selectedRows, rowId]);
    } else {
      onSelectionChange?.(selectedRows.filter(id => id !== rowId));
    }
  };

  const tableClasses = [
    'table-container',
    className
  ].filter(Boolean).join(' ');

  if (loading) {
    return (
      <div className={tableClasses}>
        <div className="table-loading">
          <div className="table-spinner" />
          <p>Cargando datos...</p>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className={tableClasses}>
        <div className="table-empty">
          <p>{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={tableClasses} {...props}>
      <div className="table-wrapper">
        <table className="table">
          <thead className="table__header">
            <tr>
              {selectable && (
                <th className="table__header-cell table__header-cell--checkbox">
                  <input
                    type="checkbox"
                    checked={selectedRows.length === data.length}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`table__header-cell ${
                    sortable && column.sortable !== false ? 'table__header-cell--sortable' : ''
                  }`}
                  onClick={() => column.sortable !== false && handleSort(column.key)}
                >
                  <div className="table__header-content">
                    <span>{column.title}</span>
                    {sortable && sortConfig.key === column.key && (
                      <span className="table__sort-indicator">
                        {sortConfig.direction === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </th>
              ))}
              {actions && (
                <th className="table__header-cell table__header-cell--actions">
                  Acciones
                </th>
              )}
            </tr>
          </thead>
          <tbody className="table__body">
            {sortedData.map((row, index) => (
              <tr
                key={row.id || index}
                className={`table__row ${
                  onRowClick ? 'table__row--clickable' : ''
                } ${
                  selectedRows.includes(row.id) ? 'table__row--selected' : ''
                }`}
                onClick={() => onRowClick?.(row)}
              >
                {selectable && (
                  <td className="table__cell table__cell--checkbox">
                    <input
                      type="checkbox"
                      checked={selectedRows.includes(row.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleRowSelect(row.id, e.target.checked);
                      }}
                    />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.key} className="table__cell">
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </td>
                ))}
                {actions && (
                  <td className="table__cell table__cell--actions">
                    <div className="table__actions">
                      {actions(row)}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && (
        <div className="table__pagination">
          {pagination}
        </div>
      )}
    </div>
  );
};

export default Table;
