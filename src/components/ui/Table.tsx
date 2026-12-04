import React from 'react';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  align?: 'left' | 'center' | 'right';
}

interface TableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
  className?: string;
  striped?: boolean;
  hoverable?: boolean;
  bordered?: boolean;
}

export function Table<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage = 'Nenhum dado encontrado',
  className = '',
  striped = true,
  hoverable = true,
  bordered: _bordered = true
}: TableProps<T>) {
  if (data.length === 0) {
    return (
      <div className={`bg-white border border-slate-200 rounded-xl ${className}`}>
        <div className="text-center py-16">
          <p className="text-slate-500">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto bg-white border border-slate-200 rounded-xl ${className}`}>
      <table className="w-full" role="grid">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                scope="col"
                className={`
                  px-4 py-3.5 text-sm font-semibold text-slate-700
                  ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                  ${column.headerClassName || ''}
                `}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={`divide-y divide-slate-100 ${striped ? 'bg-white' : ''}`}>
          {data.map((row, rowIndex) => (
            <tr
              key={keyExtractor(row)}
              className={`
                ${hoverable ? 'hover:bg-slate-50 transition-colors' : ''}
                ${striped && rowIndex % 2 === 1 ? 'bg-slate-50/50' : ''}
              `}
            >
              {columns.map((column, colIndex) => (
                <td
                  key={colIndex}
                  className={`
                    px-4 py-3.5 text-sm text-slate-900
                    ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                    ${column.className || ''}
                  `}
                >
                  {column.render
                    ? column.render(row, rowIndex)
                    : String(row[column.key as keyof T] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Table;