import { downloadAuthenticated } from "@/lib/client/auth";
import type { Dispatch, MouseEvent, PointerEvent, SetStateAction } from "react";
import { motion } from "motion/react";
import {
  Archive,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
  Download,
  Edit,
  Folder,
  History,
  Lock,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Table2,
  Terminal as TerminalIcon,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import { SqliteResultTable, sqliteCellValue } from "../SqliteResultTable";
import { SqlConsoleTabs } from "../SqlConsoleTabs";
import { API_URL } from "../helpers";
import type {
  SqliteBackup,
  SqliteColumn,
  SqliteFile,
  SqliteHistoryEntry,
  SqliteObject,
  SqliteWorkspace as SqliteWorkspaceView,
  UserRole,
} from "../types";

type SchemaAction =
  "createTable" | "addColumn" | "createIndex" | "dropIndex" | "dropTable";
interface SchemaForm {
  table: string;
  columns: string;
  column: string;
  type: string;
  index: string;
  indexColumns: string;
  unique: boolean;
}
interface LoadRowsOptions {
  limit?: number;
  q?: string;
  sort?: string;
  order?: "asc" | "desc";
}
export interface SQLiteWorkspaceData {
  role: UserRole;
  files: SqliteFile[];
  selected: string;
  objects: SqliteObject[];
  selectedTable: string;
  rows: Record<string, unknown>[];
  sql: string;
  result: Record<string, unknown>[];
  message: string | null;
  loading: boolean;
  workspace: SqliteWorkspaceView;
  columns: SqliteColumn[];
  identityKind: "primaryKey" | "rowid" | "none";
  total: number;
  offset: number;
  limit: number;
  search: string;
  sort: string;
  order: "asc" | "desc";
  schemaAction: SchemaAction;
  schemaForm: SchemaForm;
  importFormat: "csv" | "json";
  importData: string;
  stats: Record<string, unknown> | null;
  backups: SqliteBackup[];
  plan: Record<string, unknown>[];
  history: SqliteHistoryEntry[];
  sidebarWidth: number;
  highlightedRow: number | null;
}
export interface SQLiteWorkspaceActions {
  showOpen: () => void;
  loadFiles: () => void;
  open: (path: string) => void | Promise<void>;
  remove: (path: string) => void;
  openContextMenu: (
    event: MouseEvent,
    kind: "database" | "object",
    item: SqliteFile | SqliteObject,
  ) => void;
  startResize: (event: PointerEvent, target: "sqlite") => void;
  loadRows: (
    database: string,
    table: string,
    offset: number,
    options?: LoadRowsOptions,
  ) => void | Promise<void>;
  setWorkspace: Dispatch<SetStateAction<SqliteWorkspaceView>>;
  setAppliedSearch: Dispatch<SetStateAction<string>>;
  setSearch: Dispatch<SetStateAction<string>>;
  setSort: Dispatch<SetStateAction<string>>;
  setOrder: Dispatch<SetStateAction<"asc" | "desc">>;
  openRecord: (mode: "add" | "edit", row?: Record<string, unknown>) => void;
  deleteRecord: (row: Record<string, unknown>) => void;
  loadOperations: () => void | Promise<void>;
  explainQuery: () => void;
  runQuery: () => void;
  setSql: Dispatch<SetStateAction<string>>;
  clearHistory: () => void;
  setSchemaAction: Dispatch<SetStateAction<SchemaAction>>;
  setSchemaForm: Dispatch<SetStateAction<SchemaForm>>;
  setSelectedTable: Dispatch<SetStateAction<string>>;
  applySchemaAction: () => void;
  maintenance: (action: "vacuum" | "analyze" | "integrity_check") => void;
  setImportFormat: Dispatch<SetStateAction<"csv" | "json">>;
  setImportData: Dispatch<SetStateAction<string>>;
  importTable: () => void;
  backupAction: (
    action: "create" | "restore" | "delete",
    name?: string,
  ) => void;
}
export interface SQLiteWorkspaceProps {
  data: SQLiteWorkspaceData;
  actions: SQLiteWorkspaceActions;
}
export function SQLiteWorkspace({ data, actions }: SQLiteWorkspaceProps) {
  const {
    role,
    files: sqliteFiles,
    selected: selectedSqlite,
    objects: sqliteObjects,
    selectedTable: selectedSqliteTable,
    rows: sqliteRows,
    sql: sqliteSql,
    result: sqliteResult,
    message: sqliteMessage,
    loading: sqliteLoading,
    workspace: sqliteWorkspace,
    columns: sqliteColumns,
    identityKind: sqliteIdentityKind,
    total: sqliteTotal,
    offset: sqliteOffset,
    limit: sqliteLimit,
    search: sqliteSearch,
    sort: sqliteSort,
    order: sqliteOrder,
    schemaAction: sqliteSchemaAction,
    schemaForm: sqliteSchemaForm,
    importFormat: sqliteImportFormat,
    importData: sqliteImportData,
    stats: sqliteStats,
    backups: sqliteBackups,
    plan: sqlitePlan,
    history: sqliteHistory,
    sidebarWidth: sqliteSidebarWidth,
    highlightedRow: highlightedSqliteRow,
  } = data;
  const currentUser = { role };
  const {
    showOpen: showOpenSqlite,
    loadFiles: loadSqliteFiles,
    open: openSqlite,
    remove: deleteSqlite,
    openContextMenu,
    startResize,
    loadRows: loadSqliteRows,
    setWorkspace: setSqliteWorkspace,
    setAppliedSearch: setSqliteAppliedSearch,
    setSearch: setSqliteSearch,
    setSort: setSqliteSort,
    setOrder: setSqliteOrder,
    openRecord: openSqliteRecord,
    deleteRecord: deleteSqliteRecord,
    loadOperations: loadSqliteOperations,
    explainQuery: explainSqliteQuery,
    runQuery: runSqliteQuery,
    setSql: setSqliteSql,
    clearHistory: clearSqliteHistory,
    setSchemaAction: setSqliteSchemaAction,
    setSchemaForm: setSqliteSchemaForm,
    setSelectedTable: setSelectedSqliteTable,
    applySchemaAction: applySqliteSchemaAction,
    maintenance: sqliteMaintenance,
    setImportFormat: setSqliteImportFormat,
    setImportData: setSqliteImportData,
    importTable: importSqliteTable,
    backupAction: sqliteBackupAction,
  } = actions;
  return (
    <motion.div
      key="sqlite-tab"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="workspace-screen w-full h-full overflow-y-auto"
    >
      <div className="max-w-[1600px] mx-auto p-3 sm:p-6 space-y-4">
        <div className="workspace-heading flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="mr-auto">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-[var(--ios-accent)]" />
              <h3 className="text-lg font-bold text-[var(--text-primary)] uppercase tracking-wider">
                SQLite Studio
              </h3>
              <span className="glass-badge px-2.5 py-0.5 text-[10px] font-mono text-[var(--ios-accent)]">
                LOCAL DATA LAB
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)] font-mono">
              Browse, mutate, inspect and safeguard server databases
            </p>
          </div>
          <button
            onClick={showOpenSqlite}
            className="glass-btn-primary flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold"
          >
            <Folder className="w-4 h-4" />
            Mở SQLite
          </button>
          <button
            onClick={() => loadSqliteFiles()}
            className="glass-btn-secondary flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium"
          >
            <RefreshCw
              className={`w-4 h-4 ${sqliteLoading ? "animate-spin" : ""}`}
            />
            Quét lại
          </button>
        </div>
        {sqliteMessage && (
          <div
            className={`glass-tier-2 px-3.5 py-2.5 rounded-xl text-xs font-mono ${/không|lỗi|thất bại|invalid|error/i.test(sqliteMessage) ? "border-[var(--ios-danger)]/35 text-[var(--ios-danger)]" : "border-[var(--ios-success)]/35 text-[var(--ios-success)]"}`}
          >
            {sqliteMessage}
          </div>
        )}

        <div
          className="sqlite-layout gap-4 items-start"
          style={
            {
              "--sqlite-sidebar-width": `${sqliteSidebarWidth}px`,
            } as import("react").CSSProperties
          }
        >
          <aside className="sqlite-sidebar glass-tier-1 relative rounded-2xl overflow-hidden lg:sticky lg:top-0">
            <div className="flex items-center px-4 py-3 border-b border-[var(--glass-hairline)]">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                Databases
              </h4>
              <span className="glass-badge ml-auto px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)]">
                {sqliteFiles.length}
              </span>
            </div>
            <div className="max-h-52 lg:max-h-[32vh] overflow-y-auto p-2 space-y-1.5">
              {sqliteLoading && sqliteFiles.length === 0
                ? Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="skeleton-card" />
                  ))
                : sqliteFiles.length === 0 && (
                    <p className="p-5 text-center text-xs text-[var(--text-muted)]">
                      Chưa tìm thấy database SQLite.
                    </p>
                  )}
              {sqliteFiles.map((file) => (
                <button
                  key={file.path}
                  onContextMenu={(event) =>
                    openContextMenu(event, "database", file)
                  }
                  onClick={() => {
                    setSqliteWorkspace("data");
                    setSqliteAppliedSearch("");
                    setSqliteSearch("");
                    setSqliteSort("");
                    openSqlite(file.path);
                  }}
                  className={`glass-nested w-full text-left p-3 rounded-xl border transition-colors ${selectedSqlite === file.path ? "border-[var(--ios-accent)]/40 bg-[var(--ios-accent-soft)]" : "border-transparent bg-transparent hover:bg-[var(--glass-nested-hover)]"}`}
                >
                  <span className="flex items-center gap-2 text-xs text-[var(--text-primary)] font-semibold">
                    <Database
                      className={`w-4 h-4 shrink-0 ${file.protected ? "text-[var(--ios-warning)]" : "text-[var(--ios-accent)]"}`}
                    />
                    <span className="truncate">{file.name}</span>
                    {file.protected && (
                      <Lock className="w-3 h-3 ml-auto text-[var(--ios-warning)]" />
                    )}
                  </span>
                  <span
                    className="block mt-1 text-[10px] text-[var(--text-secondary)] font-mono truncate"
                    title={file.path}
                  >
                    {file.path}
                  </span>
                  <span className="block mt-1 text-[10px] text-[var(--text-muted)]">
                    {(file.size / 1024).toFixed(1)} KB ·{" "}
                    {new Date(file.mtime).toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
            {selectedSqlite && (
              <>
                <div className="px-4 py-2 border-y border-[var(--glass-hairline)] text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                  Objects
                </div>
                <div className="max-h-64 overflow-y-auto p-2 space-y-1">
                  {sqliteObjects.map((object) => (
                    <button
                      key={`${object.type}:${object.name}`}
                      onContextMenu={(event) =>
                        openContextMenu(event, "object", object)
                      }
                      disabled={!["table", "view"].includes(object.type)}
                      onClick={() => {
                        setSqliteWorkspace("data");
                        setSqliteSearch("");
                        setSqliteAppliedSearch("");
                        setSqliteSort("");
                        loadSqliteRows(selectedSqlite, object.name, 0, {
                          q: "",
                          sort: "",
                        });
                      }}
                      title={object.sql || object.name}
                      className={`glass-nested w-full flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-xs transition-colors ${selectedSqliteTable === object.name ? "border-[var(--ios-accent)]/35 bg-[var(--ios-accent-soft)] font-semibold text-[var(--ios-accent)]" : "border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)] disabled:opacity-50 disabled:hover:bg-transparent"}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${object.type === "table" ? "bg-[var(--ios-success)]" : object.type === "view" ? "bg-[var(--ios-accent)]" : "bg-[var(--text-muted)]"}`}
                      />
                      <span className="truncate">{object.name}</span>
                      <span className="ml-auto text-[9px] uppercase text-[var(--text-muted)]">
                        {object.type}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div
              role="separator"
              tabIndex={0}
              aria-label="Thay đổi chiều rộng trình duyệt SQLite"
              aria-orientation="vertical"
              onPointerDown={(event) => startResize(event, "sqlite")}
              className="sidebar-resizer -right-1"
            />
          </aside>

          <section className="min-w-0 space-y-4">
            {!selectedSqlite ? (
              <div className="glass-tier-2 min-h-96 rounded-2xl border-dashed flex flex-col items-center justify-center text-center p-8">
                <Database className="w-12 h-12 text-[var(--text-muted)] mb-3" />
                <h4 className="text-[var(--text-primary)] font-semibold">Chọn một database</h4>
                <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
                  Khám phá bảng, chỉnh sửa dữ liệu, chạy truy vấn và quản lý
                  backup từ một workspace.
                </p>
              </div>
            ) : (
              <>
                <div className="glass-tier-2 rounded-2xl overflow-hidden">
                  <div className="p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
                    <div className="min-w-0 mr-auto">
                      <h4 className="text-sm text-[var(--text-primary)] font-bold font-mono truncate">
                        {selectedSqlite}
                      </h4>
                      <p className="text-[11px] text-[var(--text-secondary)] font-mono">
                        {
                          sqliteObjects.filter((item) => item.type === "table")
                            .length
                        }{" "}
                        bảng ·{" "}
                        {
                          sqliteObjects.filter((item) => item.type === "view")
                            .length
                        }{" "}
                        view ·{" "}
                        {
                          sqliteObjects.filter((item) => item.type === "index")
                            .length
                        }{" "}
                        index
                      </p>
                    </div>
                    <button
                      onClick={() => openSqlite(selectedSqlite)}
                      className="glass-btn-secondary px-3 py-1.5 text-xs"
                    >
                      Làm mới
                    </button>
                    {currentUser.role === "root" &&
                      !sqliteFiles.find((file) => file.path === selectedSqlite)
                        ?.protected && (
                        <button
                          onClick={() => deleteSqlite(selectedSqlite)}
                          className="glass-btn-danger px-3 py-1.5 text-xs"
                        >
                          Xóa database
                        </button>
                      )}
                  </div>
                  <div className="flex overflow-x-auto border-t border-[var(--glass-hairline)] px-2">
                    {(
                      [
                        {
                          key: "data",
                          label: "Data browser",
                          icon: Table2,
                        },
                        {
                          key: "sql",
                          label: "SQL console",
                          icon: TerminalIcon,
                        },
                        {
                          key: "schema",
                          label: "Schema",
                          icon: Wrench,
                        },
                        {
                          key: "operations",
                          label: "Operations",
                          icon: Archive,
                        },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.key}
                        onClick={() => {
                          setSqliteWorkspace(item.key);
                          if (item.key === "operations") loadSqliteOperations();
                        }}
                        className={`flex items-center gap-2 px-4 py-3 border-b-2 text-[11px] uppercase tracking-wider font-bold whitespace-nowrap transition-colors ${sqliteWorkspace === item.key ? "border-[var(--ios-accent)] text-[var(--ios-accent)]" : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}`}
                      >
                        <item.icon className="w-3.5 h-3.5" />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {sqliteWorkspace === "data" && (
                  <div
                    className="glass-tier-2 rounded-2xl overflow-hidden"
                    aria-busy={sqliteLoading}
                  >
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        setSqliteAppliedSearch(sqliteSearch.trim());
                        loadSqliteRows(selectedSqlite, selectedSqliteTable, 0, {
                          q: sqliteSearch.trim(),
                        });
                      }}
                      className="p-3 border-b border-[var(--glass-hairline)] flex flex-col md:flex-row gap-2"
                    >
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[var(--text-muted)]" />
                        <input
                          aria-label="Tìm trong bảng SQLite"
                          value={sqliteSearch}
                          onChange={(event) =>
                            setSqliteSearch(event.target.value)
                          }
                          disabled={!selectedSqliteTable}
                          placeholder="Tìm trong mọi cột..."
                          className="glass-input w-full pl-9 pr-3 py-2 text-xs outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={!selectedSqliteTable}
                        className="glass-btn-secondary px-3.5 py-2 text-xs disabled:opacity-30"
                      >
                        Tìm
                      </button>
                      <select
                        value={sqliteLimit}
                        onChange={(event) =>
                          loadSqliteRows(
                            selectedSqlite,
                            selectedSqliteTable,
                            0,
                            {
                              limit: Number(event.target.value),
                            },
                          )
                        }
                        disabled={!selectedSqliteTable}
                        className="glass-input px-2.5 py-2 text-xs"
                      >
                        <option value={10}>10 / trang</option>
                        <option value={25}>25 / trang</option>
                        <option value={50}>50 / trang</option>
                        <option value={100}>100 / trang</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => openSqliteRecord("add")}
                        disabled={
                          !selectedSqliteTable ||
                          sqliteObjects.find(
                            (item) => item.name === selectedSqliteTable,
                          )?.type === "view"
                        }
                        className="glass-btn-primary flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold disabled:opacity-30"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Thêm dòng
                      </button>
                    </form>
                    <div className="overflow-auto max-h-[55vh]">
                      <table className="glass-table min-w-full text-left text-[11px] font-mono">
                        <thead className="sticky top-0 z-[1] bg-[var(--glass-table-head-bg)] text-[var(--text-secondary)]">
                          <tr>
                            <th className="w-20 px-3 py-2.5 border-b border-r border-[var(--glass-hairline)] font-semibold">
                              Actions
                            </th>
                            {Array.from(
                              new Set(
                                sqliteRows.flatMap((row) => Object.keys(row)),
                              ),
                            ).map((column) => (
                              <th
                                key={column}
                                className="px-3 py-2.5 border-b border-r border-[var(--glass-hairline)] whitespace-nowrap font-semibold"
                              >
                                <button
                                  onClick={() => {
                                    const order =
                                      sqliteSort === column &&
                                      sqliteOrder === "asc"
                                        ? "desc"
                                        : "asc";
                                    setSqliteSort(column);
                                    setSqliteOrder(order);
                                    loadSqliteRows(
                                      selectedSqlite,
                                      selectedSqliteTable,
                                      0,
                                      {
                                        sort: column,
                                        order,
                                      },
                                    );
                                  }}
                                  className={
                                    sqliteSort === column
                                      ? "text-[var(--ios-accent)] font-bold"
                                      : "hover:text-[var(--text-primary)]"
                                  }
                                >
                                  {column}{" "}
                                  {sqliteSort === column
                                    ? sqliteOrder === "asc"
                                      ? "↑"
                                      : "↓"
                                    : ""}
                                </button>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--glass-hairline)]">
                          {sqliteLoading && !sqliteRows.length
                            ? Array.from({ length: 6 }).map((_, index) => (
                                <tr
                                  key={`sqlite-skeleton-${index}`}
                                  className="skeleton-row"
                                >
                                  <td
                                    colSpan={Math.max(
                                      2,
                                      sqliteColumns.length + 1,
                                    )}
                                  >
                                    <span />
                                  </td>
                                </tr>
                              ))
                            : sqliteRows.map((row, index) => (
                                <tr
                                  key={index}
                                  className={
                                    highlightedSqliteRow === index
                                      ? "sqlite-row-highlight"
                                      : "transition-colors hover:bg-[var(--glass-nested-hover)]"
                                  }
                                >
                                  <td className="px-3 py-2 border-r border-[var(--glass-hairline)]">
                                    <div className="flex gap-2">
                                      <button
                                        disabled={sqliteIdentityKind === "none"}
                                        onClick={() =>
                                          openSqliteRecord("edit", row)
                                        }
                                        title={
                                          sqliteIdentityKind === "none"
                                            ? "Bảng không có khóa ổn định"
                                            : "Sửa"
                                        }
                                        className="text-[var(--ios-accent)] transition-opacity hover:opacity-80 disabled:text-[var(--text-muted)] disabled:opacity-35"
                                      >
                                        <Edit className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        disabled={sqliteIdentityKind === "none"}
                                        onClick={() => deleteSqliteRecord(row)}
                                        title={
                                          sqliteIdentityKind === "none"
                                            ? "Bảng không có khóa ổn định"
                                            : "Xóa"
                                        }
                                        className="text-[var(--ios-danger)] transition-opacity hover:opacity-80 disabled:text-[var(--text-muted)] disabled:opacity-35"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                  {Object.keys(row).map((column) => (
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
                      {!sqliteLoading && !sqliteRows.length && (
                        <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                          {selectedSqliteTable
                            ? "Không có dữ liệu phù hợp."
                            : "Chọn một table hoặc view."}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3 py-2.5 border-t border-[var(--glass-hairline)] text-[11px] text-[var(--text-secondary)]">
                      <span>
                        {sqliteTotal
                          ? `${sqliteOffset + 1}-${Math.min(sqliteOffset + sqliteRows.length, sqliteTotal)} / ${sqliteTotal}`
                          : "0 dòng"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          title="Trang đầu"
                          disabled={sqliteOffset === 0}
                          onClick={() =>
                            loadSqliteRows(
                              selectedSqlite,
                              selectedSqliteTable,
                              0,
                            )
                          }
                          className="glass-btn-secondary p-1.5 disabled:opacity-30"
                        >
                          <ChevronsLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          title="Trang trước"
                          disabled={sqliteOffset === 0}
                          onClick={() =>
                            loadSqliteRows(
                              selectedSqlite,
                              selectedSqliteTable,
                              Math.max(0, sqliteOffset - sqliteLimit),
                            )
                          }
                          className="glass-btn-secondary p-1.5 disabled:opacity-30"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2 font-mono text-[var(--text-primary)]">
                          Trang {Math.floor(sqliteOffset / sqliteLimit) + 1} /{" "}
                          {Math.max(1, Math.ceil(sqliteTotal / sqliteLimit))}
                        </span>
                        <button
                          title="Trang sau"
                          disabled={
                            sqliteOffset + sqliteRows.length >= sqliteTotal
                          }
                          onClick={() =>
                            loadSqliteRows(
                              selectedSqlite,
                              selectedSqliteTable,
                              sqliteOffset + sqliteLimit,
                            )
                          }
                          className="glass-btn-secondary p-1.5 disabled:opacity-30"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          title="Trang cuối"
                          disabled={
                            sqliteOffset + sqliteRows.length >= sqliteTotal
                          }
                          onClick={() =>
                            loadSqliteRows(
                              selectedSqlite,
                              selectedSqliteTable,
                              Math.max(
                                0,
                                (Math.ceil(sqliteTotal / sqliteLimit) - 1) *
                                  sqliteLimit,
                              ),
                            )
                          }
                          className="glass-btn-secondary p-1.5 disabled:opacity-30"
                        >
                          <ChevronsRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {sqliteWorkspace === "sql" && (
                  <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-4">
                    <div className="min-w-0 space-y-4">
                      <div className="glass-tier-2 rounded-2xl overflow-hidden">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3 border-b border-[var(--glass-hairline)]">
                          <div className="mr-auto">
                            <h4 className="text-xs text-[var(--text-primary)] font-bold uppercase tracking-wider">
                              SQL Console
                            </h4>
                            <p className="text-[10px] text-[var(--text-muted)] font-mono">
                              Ctrl/Cmd+Enter để chạy truy vấn
                            </p>
                          </div>
                          <button
                            onClick={explainSqliteQuery}
                            disabled={sqliteLoading || !sqliteSql.trim()}
                            className="glass-btn-secondary flex items-center justify-center gap-1.5 px-3 py-2 text-xs disabled:opacity-40"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            Query plan
                          </button>
                          <button
                            onClick={runSqliteQuery}
                            disabled={sqliteLoading || !sqliteSql.trim()}
                            className="glass-btn-primary flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-40"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Chạy SQL
                          </button>
                        </div>
                        <SqlConsoleTabs key={selectedSqlite} database={selectedSqlite} sql={sqliteSql} setSql={setSqliteSql} objects={sqliteObjects} loading={sqliteLoading} onRun={runSqliteQuery} />
                        <div className="border-t border-[var(--glass-hairline)]">
                          {sqliteLoading ? (
                            <div className="p-4 space-y-2">
                              {Array.from({
                                length: 4,
                              }).map((_, index) => (
                                <div key={index} className="skeleton-line" />
                              ))}
                            </div>
                          ) : (
                            <SqliteResultTable
                              rows={sqliteResult}
                              empty="Kết quả truy vấn sẽ hiển thị tại đây."
                            />
                          )}
                        </div>
                      </div>
                      {sqlitePlan.length > 0 && (
                        <div className="glass-tier-2 rounded-2xl overflow-hidden">
                          <div className="px-4 py-3 border-b border-[var(--glass-hairline)] text-[10px] uppercase font-bold tracking-wider text-[var(--ios-accent)]">
                            Query plan
                          </div>
                          <SqliteResultTable
                            rows={sqlitePlan}
                            empty="Không có query plan."
                          />
                        </div>
                      )}
                    </div>
                    <aside className="glass-tier-2 rounded-2xl overflow-hidden self-start">
                      <div className="flex items-center px-3.5 py-3 border-b border-[var(--glass-hairline)]">
                        <History className="w-3.5 h-3.5 text-[var(--text-secondary)] mr-2" />
                        <h4 className="text-[10px] uppercase font-bold tracking-wider text-[var(--text-secondary)]">
                          SQL History
                        </h4>
                        {sqliteHistory.length > 0 && (
                          <button
                            onClick={clearSqliteHistory}
                            className="ml-auto text-[10px] font-medium text-[var(--ios-danger)] hover:underline"
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                      <div className="max-h-[60vh] overflow-y-auto divide-y divide-[var(--glass-hairline)]">
                        {sqliteHistory
                          .filter((entry) => entry.path === selectedSqlite)
                          .map((entry) => (
                            <button
                              key={entry.id}
                              onClick={() => setSqliteSql(entry.sql)}
                              className="w-full p-3 text-left transition-colors hover:bg-[var(--glass-nested-hover)]"
                            >
                              <code className="block line-clamp-3 text-[11px] text-[var(--text-primary)]">
                                {entry.sql}
                              </code>
                              <span
                                className={`block mt-2 text-[10px] font-mono ${entry.success ? "text-[var(--ios-success)]" : "text-[var(--ios-danger)]"}`}
                              >
                                {new Date(entry.ranAt).toLocaleString()} ·{" "}
                                {entry.durationMs} ms
                                {entry.rowCount !== undefined
                                  ? ` · ${entry.rowCount} rows`
                                  : ""}
                              </span>
                            </button>
                          ))}
                        {!sqliteHistory.some(
                          (entry) => entry.path === selectedSqlite,
                        ) && (
                          <p className="p-6 text-center text-xs text-[var(--text-muted)]">
                            Chưa có truy vấn trong database này.
                          </p>
                        )}
                      </div>
                    </aside>
                  </div>
                )}

                {sqliteWorkspace === "schema" && (
                  <div className="grid xl:grid-cols-[minmax(0,1fr)_360px] gap-4">
                    <div className="glass-tier-2 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 border-b border-[var(--glass-hairline)] text-[10px] uppercase font-bold tracking-wider text-[var(--text-secondary)]">
                        Schema objects
                      </div>
                      <div className="divide-y divide-[var(--glass-hairline)]">
                        {sqliteObjects.map((object) => (
                          <div
                            key={`${object.type}:${object.name}`}
                            className="p-4"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full ${object.type === "table" ? "bg-[var(--ios-success)]" : object.type === "view" ? "bg-[var(--ios-accent)]" : "bg-[var(--ios-warning)]"}`}
                              />
                              <span className="text-xs font-bold text-[var(--text-primary)]">
                                {object.name}
                              </span>
                              <span className="glass-badge ml-auto px-2 py-0.5 text-[9px] uppercase text-[var(--text-muted)]">
                                {object.type}
                              </span>
                            </div>
                            {object.sql && (
                              <pre className="glass-nested mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-xl p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                                {object.sql}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="glass-tier-2 rounded-2xl p-4 space-y-4 self-start">
                      <div>
                        <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
                          Schema manager
                        </h4>
                        <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                          DDL actions are sent as structured payloads.
                        </p>
                      </div>
                      <select
                        value={sqliteSchemaAction}
                        onChange={(event) =>
                          setSqliteSchemaAction(
                            event.target.value as typeof sqliteSchemaAction,
                          )
                        }
                        className="glass-input w-full px-3 py-2 text-xs"
                      >
                        <option value="createTable">Create table</option>
                        <option value="addColumn">Add column</option>
                        <option value="createIndex">Create index</option>
                        <option value="dropIndex">Drop index</option>
                        <option value="dropTable">Drop table</option>
                      </select>
                      {sqliteSchemaAction === "createTable" && (
                        <>
                          <input
                            value={sqliteSchemaForm.table}
                            onChange={(event) =>
                              setSqliteSchemaForm((form) => ({
                                ...form,
                                table: event.target.value,
                              }))
                            }
                            placeholder="Table name"
                            className="glass-input w-full px-3 py-2 text-xs"
                          />
                          <textarea
                            value={sqliteSchemaForm.columns}
                            onChange={(event) =>
                              setSqliteSchemaForm((form) => ({
                                ...form,
                                columns: event.target.value,
                              }))
                            }
                            placeholder="One column definition per line"
                            className="glass-input w-full min-h-32 resize-y p-3 font-mono text-xs"
                          />
                        </>
                      )}
                      {sqliteSchemaAction === "addColumn" && (
                        <>
                          <input
                            value={
                              selectedSqliteTable || sqliteSchemaForm.table
                            }
                            onChange={(event) =>
                              setSqliteSchemaForm((form) => ({
                                ...form,
                                table: event.target.value,
                              }))
                            }
                            placeholder="Table"
                            className="glass-input w-full px-3 py-2 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              value={sqliteSchemaForm.column}
                              onChange={(event) =>
                                setSqliteSchemaForm((form) => ({
                                  ...form,
                                  column: event.target.value,
                                }))
                              }
                              placeholder="Column name"
                              className="glass-input px-3 py-2 text-xs"
                            />
                            <input
                              value={sqliteSchemaForm.type}
                              onChange={(event) =>
                                setSqliteSchemaForm((form) => ({
                                  ...form,
                                  type: event.target.value,
                                }))
                              }
                              placeholder="TEXT"
                              className="glass-input px-3 py-2 text-xs"
                            />
                          </div>
                        </>
                      )}
                      {sqliteSchemaAction === "createIndex" && (
                        <>
                          <input
                            value={
                              selectedSqliteTable || sqliteSchemaForm.table
                            }
                            onChange={(event) =>
                              setSqliteSchemaForm((form) => ({
                                ...form,
                                table: event.target.value,
                              }))
                            }
                            placeholder="Table"
                            className="glass-input w-full px-3 py-2 text-xs"
                          />
                          <input
                            value={sqliteSchemaForm.index}
                            onChange={(event) =>
                              setSqliteSchemaForm((form) => ({
                                ...form,
                                index: event.target.value,
                              }))
                            }
                            placeholder="Index name"
                            className="glass-input w-full px-3 py-2 text-xs"
                          />
                          <input
                            value={sqliteSchemaForm.indexColumns}
                            onChange={(event) =>
                              setSqliteSchemaForm((form) => ({
                                ...form,
                                indexColumns: event.target.value,
                              }))
                            }
                            placeholder="column_a, column_b"
                            className="glass-input w-full px-3 py-2 text-xs"
                          />
                          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                            <input
                              type="checkbox"
                              checked={sqliteSchemaForm.unique}
                              onChange={(event) =>
                                setSqliteSchemaForm((form) => ({
                                  ...form,
                                  unique: event.target.checked,
                                }))
                              }
                              className="accent-[var(--ios-accent)]"
                            />
                            Unique index
                          </label>
                        </>
                      )}
                      {sqliteSchemaAction === "dropIndex" && (
                        <select
                          value={sqliteSchemaForm.index}
                          onChange={(event) =>
                            setSqliteSchemaForm((form) => ({
                              ...form,
                              index: event.target.value,
                            }))
                          }
                          className="glass-input w-full px-3 py-2 text-xs"
                        >
                          <option value="">Chọn index</option>
                          {sqliteObjects
                            .filter((object) => object.type === "index")
                            .map((object) => (
                              <option key={object.name} value={object.name}>
                                {object.name}
                              </option>
                            ))}
                        </select>
                      )}
                      {sqliteSchemaAction === "dropTable" && (
                        <select
                          value={selectedSqliteTable || sqliteSchemaForm.table}
                          onChange={(event) => {
                            setSelectedSqliteTable("");
                            setSqliteSchemaForm((form) => ({
                              ...form,
                              table: event.target.value,
                            }));
                          }}
                          className="glass-input w-full px-3 py-2 text-xs border-[var(--ios-danger)]/35"
                        >
                          <option value="">Chọn table</option>
                          {sqliteObjects
                            .filter((object) => object.type === "table")
                            .map((object) => (
                              <option key={object.name} value={object.name}>
                                {object.name}
                              </option>
                            ))}
                        </select>
                      )}
                      <button
                        onClick={applySqliteSchemaAction}
                        disabled={sqliteLoading}
                        className={`w-full px-4 py-2.5 text-xs font-semibold ${sqliteSchemaAction.startsWith("drop") ? "glass-btn-danger" : "glass-btn-primary"}`}
                      >
                        Áp dụng thay đổi
                      </button>
                    </div>
                  </div>
                )}

                {sqliteWorkspace === "operations" && (
                  <div className="grid xl:grid-cols-2 gap-4">
                    <div className="space-y-4">
                      <div className="glass-tier-2 rounded-2xl p-4">
                        <div className="flex items-center mb-4">
                          <BarChart3 className="w-4 h-4 text-[var(--ios-accent)] mr-2" />
                          <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
                            Database stats
                          </h4>
                          <button
                            onClick={loadSqliteOperations}
                            className="glass-btn-ghost ml-auto px-2 py-1 text-[11px]"
                          >
                            Refresh
                          </button>
                        </div>
                        {sqliteStats ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {Object.entries(sqliteStats)
                              .filter(([key]) => key !== "success")
                              .map(([key, value]) => (
                                <div
                                  key={key}
                                  className="glass-nested rounded-xl p-3"
                                >
                                  <span className="block text-[10px] uppercase text-[var(--text-muted)] truncate">
                                    {key}
                                  </span>
                                  <span className="mt-1 block text-xs font-mono text-[var(--text-primary)] break-all">
                                    {typeof value === "object"
                                      ? JSON.stringify(value)
                                      : String(value)}
                                  </span>
                                </div>
                              ))}
                          </div>
                        ) : (
                          <p className="text-xs text-[var(--text-muted)]">
                            Chưa tải thống kê.
                          </p>
                        )}
                      </div>
                      <div className="glass-tier-2 rounded-2xl p-4">
                        <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-3">
                          Maintenance
                        </h4>
                        <div className="grid sm:grid-cols-3 gap-2">
                          <button
                            onClick={() => sqliteMaintenance("vacuum")}
                            className="glass-nested px-3 py-3 rounded-xl text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--glass-nested-hover)]"
                          >
                            <Wrench className="w-4 h-4 mx-auto mb-1 text-[var(--ios-success)]" />
                            VACUUM
                          </button>
                          <button
                            onClick={() => sqliteMaintenance("analyze")}
                            className="glass-nested px-3 py-3 rounded-xl text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--glass-nested-hover)]"
                          >
                            <BarChart3 className="w-4 h-4 mx-auto mb-1 text-[var(--ios-accent)]" />
                            ANALYZE
                          </button>
                          <button
                            onClick={() => sqliteMaintenance("integrity_check")}
                            className="glass-nested px-3 py-3 rounded-xl text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--glass-nested-hover)]"
                          >
                            <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-[var(--ios-warning)]" />
                            INTEGRITY
                          </button>
                        </div>
                      </div>
                      <div className="glass-tier-2 rounded-2xl p-4 space-y-3">
                        <div>
                          <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
                            Import / Export table
                          </h4>
                          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                            Target: {selectedSqliteTable || "chọn một table"}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <select
                            value={sqliteImportFormat}
                            onChange={(event) =>
                              setSqliteImportFormat(
                                event.target.value as "csv" | "json",
                              )
                            }
                            className="glass-input px-3 py-2 text-xs"
                          >
                            <option value="csv">CSV</option>
                            <option value="json">JSON</option>
                          </select>
                          <label className="glass-btn-secondary flex-1 flex items-center justify-center gap-2 text-xs cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            Nạp file
                            <input
                              type="file"
                              accept={
                                sqliteImportFormat === "csv"
                                  ? ".csv,text/csv"
                                  : ".json,application/json"
                              }
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) file.text().then(setSqliteImportData);
                                event.target.value = "";
                              }}
                            />
                          </label>
                          {selectedSqliteTable && (
                            <a
                              href={`${API_URL}/api/sqlite/export?path=${encodeURIComponent(selectedSqlite)}&table=${encodeURIComponent(selectedSqliteTable)}&format=${sqliteImportFormat}`}
                              onClick={(event) => { event.preventDefault(); void downloadAuthenticated(event.currentTarget.href, `${selectedSqliteTable}.${sqliteImportFormat}`).catch((error) => alert(error.message)); }}
                              className="glass-btn-success flex items-center justify-center gap-2 px-3 py-2 text-xs"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Export
                            </a>
                          )}
                        </div>
                        <textarea
                          value={sqliteImportData}
                          onChange={(event) =>
                            setSqliteImportData(event.target.value)
                          }
                          placeholder={
                            sqliteImportFormat === "csv"
                              ? "id,name\n1,Ada"
                              : '[{"id":1,"name":"Ada"}]'
                          }
                          className="glass-input w-full min-h-28 resize-y p-3 font-mono text-[11px]"
                        />
                        <button
                          onClick={importSqliteTable}
                          disabled={
                            !selectedSqliteTable || !sqliteImportData.trim()
                          }
                          className="glass-btn-primary w-full py-2.5 text-xs font-semibold disabled:opacity-30"
                        >
                          Import vào {selectedSqliteTable || "table"}
                        </button>
                      </div>
                    </div>
                    <div className="glass-tier-2 rounded-2xl overflow-hidden self-start">
                      <div className="flex items-center p-4 border-b border-[var(--glass-hairline)]">
                        <Archive className="w-4 h-4 text-[var(--ios-accent)] mr-2" />
                        <div>
                          <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
                            Backups
                          </h4>
                          <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                            Restore points for this database
                          </p>
                        </div>
                        <button
                          onClick={() => sqliteBackupAction("create")}
                          className="glass-btn-secondary ml-auto flex items-center gap-1.5 px-3 py-2 text-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Tạo backup
                        </button>
                      </div>
                      <div className="divide-y divide-[var(--glass-hairline)]">
                        {sqliteBackups.map((backup) => (
                          <div
                            key={backup.name}
                            className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors hover:bg-[var(--glass-nested-hover)]"
                          >
                            <div className="min-w-0 mr-auto">
                              <p className="text-xs font-mono text-[var(--text-primary)] truncate">
                                {backup.name}
                              </p>
                              <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                                {backup.mtime
                                  ? new Date(backup.mtime).toLocaleString()
                                  : "Không rõ thời gian"}
                                {backup.size !== undefined
                                  ? ` · ${(backup.size / 1024).toFixed(1)} KB`
                                  : ""}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <a
                                title="Download"
                                href={`${API_URL}/api/sqlite/backups/${encodeURIComponent(backup.name)}/download`}
                                onClick={(event) => { event.preventDefault(); void downloadAuthenticated(event.currentTarget.href, backup.name).catch((error) => alert(error.message)); }}
                                className="glass-btn-secondary p-2"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              {currentUser.role === "root" && (
                                <>
                                  <button
                                    title="Restore"
                                    onClick={() =>
                                      sqliteBackupAction("restore", backup.name)
                                    }
                                    className="glass-btn-secondary p-2 text-[var(--ios-accent)]"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    title="Delete"
                                    onClick={() =>
                                      sqliteBackupAction("delete", backup.name)
                                    }
                                    className="glass-btn-danger p-2"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                        {sqliteBackups.length === 0 && (
                          <p className="p-8 text-center text-xs text-[var(--text-muted)]">
                            Chưa có backup.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </motion.div>
  );
}
