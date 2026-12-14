interface SqliteResultTableProps {
  rows: Record<string, unknown>[];
  empty: string;
}

export function sqliteCellValue(value: unknown) {
  if (value === null)
    return <span className="text-[var(--text-muted)] italic">NULL</span>;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function SqliteResultTable({ rows, empty }: SqliteResultTableProps) {
  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  if (!rows.length)
    return <div className="p-8 text-center text-xs text-[var(--text-muted)]">{empty}</div>;
  return (
    <div className="max-h-96 overflow-auto">
      <table className="glass-table min-w-full text-left text-[11px] font-mono">
        <thead className="sticky top-0 z-[1] bg-[var(--glass-table-head-bg)] text-[var(--text-secondary)]">
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                className="px-3 py-2.5 border-b border-r border-[var(--glass-hairline)] whitespace-nowrap font-semibold"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--glass-hairline)]">
          {rows.map((row, index) => (
            <tr key={index} className="transition-colors hover:bg-[var(--glass-nested-hover)]">
              {columns.map((column) => (
                <td
                  key={column}
                  className="max-w-80 px-3 py-2 border-r border-[var(--glass-hairline)] text-[var(--text-primary)] whitespace-pre-wrap break-all"
                >
                  {sqliteCellValue(row[column])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
