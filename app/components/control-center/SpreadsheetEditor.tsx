"use client";

import { GripVertical, Plus, Trash2 } from "lucide-react";
import { useState, type DragEvent } from "react";

interface SpreadsheetEditorProps {
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}

const columnName = (index: number) => {
  let name = "";
  let value = index + 1;
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
};

const parseCsv = (value: string) => {
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character === '"') {
      if (quoted && value[index + 1] === '"') { cell += '"'; index += 1; }
      else quoted = !quoted;
    } else if (character === "," && !quoted) { rows.at(-1)?.push(cell); cell = ""; }
    else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && value[index + 1] === "\n") index += 1;
      rows.at(-1)?.push(cell); rows.push([]); cell = "";
    } else cell += character;
  }
  rows.at(-1)?.push(cell);
  if (rows.length > 1 && rows.at(-1)?.every((item) => !item)) rows.pop();
  const width = Math.max(1, ...rows.map((row) => row.length));
  return rows.length ? rows.map((row) => [...row, ...Array(Math.max(0, width - row.length)).fill("")]) : [[""]];
};

const stringifyCsv = (rows: string[][]) => rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n");

export function SpreadsheetEditor({ value, readOnly, onChange }: SpreadsheetEditorProps) {
  const [draggedRow, setDraggedRow] = useState<number | null>(null);
  const rows = parseCsv(value);
  const update = (next: string[][]) => onChange(stringifyCsv(next));
  const columns = Math.max(1, ...rows.map((row) => row.length));
  const moveRow = (from: number, to: number) => {
    if (from === to) return;
    const next = [...rows];
    const [row] = next.splice(from, 1);
    next.splice(to, 0, row);
    update(next);
  };
  const onRowDragOver = (event: DragEvent<HTMLTableRowElement>, rowIndex: number) => {
    if (readOnly || draggedRow === null) return;
    event.preventDefault();
    if (draggedRow !== rowIndex) moveRow(draggedRow, rowIndex);
    setDraggedRow(rowIndex);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-transparent text-[var(--text-primary)]">
      <div className="glass-nested flex shrink-0 items-center justify-between gap-3 border-b border-[var(--glass-hairline)] px-4 py-2.5">
        <span className="text-[11px] text-[var(--text-secondary)]">
          {readOnly ? "Chế độ xem. Bấm Chỉnh sửa để thay đổi bảng." : "Kéo tay nắm ở đầu hàng để sắp xếp. Tương thích Excel và LibreOffice."}
        </span>
        {!readOnly && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => update([...rows, Array(columns).fill("")])}
              className="glass-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium"
            >
              <Plus className="h-3 w-3" />
              Thêm hàng
            </button>
            <button
              type="button"
              onClick={() => update(rows.map((row) => [...row, ""]))}
              className="glass-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium"
            >
              <Plus className="h-3 w-3" />
              Thêm cột
            </button>
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        <table className="glass-table border-separate border-spacing-0 text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-20 w-16 border-b border-r border-[var(--glass-hairline)] bg-[var(--glass-table-head-bg,var(--glass-nested-bg))]" />
              {Array.from({ length: columns }, (_, index) => (
                <th
                  key={index}
                  className="sticky top-0 z-10 min-w-40 border-b border-r border-[var(--glass-hairline)] bg-[var(--glass-table-head-bg,var(--glass-nested-bg))] px-3 py-2 text-center font-mono text-[10px] font-semibold text-[var(--text-secondary)]"
                >
                  {columnName(index)}
                </th>
              ))}
              {!readOnly && (
                <th className="sticky top-0 z-10 w-9 border-b border-[var(--glass-hairline)] bg-[var(--glass-table-head-bg,var(--glass-nested-bg))]" />
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                onDragOver={(event) => onRowDragOver(event, rowIndex)}
                onDragEnd={() => setDraggedRow(null)}
                className={draggedRow === rowIndex ? "bg-[var(--ios-accent-soft)]" : ""}
              >
                <th className="sticky left-0 z-10 border-b border-r border-[var(--glass-hairline)] bg-[var(--glass-table-head-bg,var(--glass-nested-bg))] px-1 text-right font-mono text-[10px] font-medium text-[var(--text-muted)]">
                  <span className="inline-flex items-center">
                    <span className="w-6">{rowIndex + 1}</span>
                    {!readOnly && (
                      <button
                        type="button"
                        draggable
                        onDragStart={() => setDraggedRow(rowIndex)}
                        className="cursor-grab p-1 text-[var(--text-muted)] hover:text-[var(--ios-accent)] active:cursor-grabbing"
                        aria-label={`Kéo hàng ${rowIndex + 1}`}
                      >
                        <GripVertical className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                </th>
                {Array.from({ length: columns }, (_, columnIndex) => (
                  <td key={columnIndex} className="border-b border-r border-[var(--glass-hairline)] p-0">
                    <input
                      value={row[columnIndex] || ""}
                      readOnly={readOnly}
                      onChange={(event) =>
                        update(
                          rows.map((current, index) =>
                            index === rowIndex
                              ? current.map((cell, cellIndex) => (cellIndex === columnIndex ? event.target.value : cell))
                              : current,
                          ),
                        )
                      }
                      className="h-10 w-40 bg-transparent px-3 text-[var(--text-primary)] outline-none focus:bg-[var(--ios-accent-soft)]"
                    />
                  </td>
                ))}
                {!readOnly && (
                  <td className="border-b border-[var(--glass-hairline)] text-center">
                    <button
                      type="button"
                      onClick={() => update(rows.length > 1 ? rows.filter((_, index) => index !== rowIndex) : [[...Array(columns).fill("")]])}
                      className="p-2 text-[var(--text-muted)] hover:text-[var(--ios-danger)]"
                      aria-label={`Xóa hàng ${rowIndex + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
