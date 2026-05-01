import React, { useState } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import classNames from 'classnames';
import Loading from './Loading';
import EmptyState from './EmptyState';

const DataTable = ({
  columns,
  data,
  loading,
  emptyIcon = '📭',
  emptyTitle = 'No Data Found',
  emptyDescription = 'There is nothing to display here yet.',
  onRowClick,
  striped = true,
  hoverable = true,
  compact = false,
  className,
}) => {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const handleSort = (key) => {
    if (!key) return;
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const sortedData = React.useMemo(() => {
    if (!sortConfig.key) return data;

    return [...data].sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];

      if (valA == null) return 1;
      if (valB == null) return -1;

      const comparison =
        typeof valA === 'string'
          ? valA.localeCompare(valB)
          : valA - valB;

      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [data, sortConfig]);

  if (loading) return <Loading />;

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className={classNames('overflow-x-auto', className)}>
      <table className="min-w-full divide-y divide-gray-200">
        <thead>
          <tr className="bg-gray-50">
            {columns.map((col, i) => (
              <th
                key={i}
                onClick={() => col.sortable && handleSort(col.accessor)}
                className={classNames(
                  'px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider select-none',
                  col.sortable && 'cursor-pointer hover:bg-gray-100',
                  col.headerClassName
                )}
              >
                <div className="flex items-center space-x-1">
                  <span>{col.header}</span>
                  {col.sortable && (
                    <span className="text-gray-400">
                      {sortConfig.key === col.accessor ? (
                        sortConfig.direction === 'asc' ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )
                      ) : (
                        <ChevronsUpDown size={14} />
                      )}
                    </span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {sortedData.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              onClick={() => onRowClick && onRowClick(row)}
              className={classNames(
                'transition-colors duration-150',
                striped && rowIndex % 2 === 1 && 'bg-gray-50',
                hoverable && 'hover:bg-primary-50',
                onRowClick && 'cursor-pointer',
                compact ? 'h-12' : 'h-16'
              )}
            >
              {columns.map((col, colIndex) => (
                <td
                  key={colIndex}
                  className={classNames(
                    'px-6 py-3 text-sm text-gray-800 whitespace-nowrap',
                    col.cellClassName
                  )}
                >
                  {col.render
                    ? col.render(row, rowIndex)
                    : row[col.accessor] ?? '-'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;