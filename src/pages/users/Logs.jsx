import { useEffect, useState } from "react";
import "../../styles/logs.css";

const PAGE_SIZE = 5;

function Logs() 
{
  const [logs, setLogs] =
    useState([]);

  const [loading, setLoading] =
  useState(true);

  const [logsError, setLogsError] =
    useState("");

  const [page, setPage] =
  useState(1);

  const [total, setTotal] =
    useState(0);

  const totalPages = Math.max(
  1,
  Math.ceil(total / PAGE_SIZE)
);

const pageStart =
  total === 0
    ? 0
    : (page - 1) * PAGE_SIZE + 1;

const pageEnd = Math.min(
  page * PAGE_SIZE,
  total
);

  const visiblePageCount = 5;

const startPage = Math.max(
  1,
  Math.min(
    page - Math.floor(visiblePageCount / 2),
    totalPages - visiblePageCount + 1
  )
);

const pageNumbers = Array.from(
  { length: Math.min(totalPages, visiblePageCount) },
  (_, i) => startPage + i
);

  const [appliedFilters, setAppliedFilters] =
  useState({
    user:"",
    role:"All Roles",
    action:"All Actions"
  });

  const [filters, setFilters] =
    useState({
      user: "",
      role: "All Roles",
      action: "All Actions"
    });

 
useEffect(() => {
  const controller = new AbortController();

  async function fetchLogs() {
    setLoading(true);
    setLogsError("");

    try {
      const params = new URLSearchParams();

      params.set("page", String(page));

      if (appliedFilters.user.trim()) {
        params.set(
          "user",
          appliedFilters.user.trim()
        );
      }

      if (appliedFilters.role !== "All Roles") {
        params.set(
          "role",
          appliedFilters.role
        );
      }

      if (appliedFilters.action !== "All Actions") {
        params.set(
          "action",
          appliedFilters.action
        );
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/users/logs?${params.toString()}`,
        { signal: controller.signal }
      );

      if (!response.ok) {
        throw new Error(
          "Failed to fetch user logs"
        );
      }

      const result = await response.json();

      if (!controller.signal.aborted) {
        setLogs(result.logs || []);
        setTotal(result.total || 0);
      }

    } catch (error) {
      if (
        error.name !== "AbortError" &&
        !controller.signal.aborted
      ) {
        console.error(
          "Error fetching logs:",
          error
        );

        setLogsError(
          "Unable to load user logs. Please try again."
        );
      }

    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  fetchLogs();

  return () => {
    controller.abort();
  };

}, [page, appliedFilters]);

    return (
    <div className="logs-content">

      {/* PAGE HEADER */}

      <div className="logs-page-header">
        <h2>User Logs</h2>

        <span className="logs-total-badge">
          {total} total logs
        </span>
      </div>

      <div className="logs-page-container">

        {/* FILTERS */}

        <div className="logs-filter-container">

          <div className="logs-filter-row">

            <div className="logs-filter-group logs-filter-user">

              <label
                className="logs-filter-label"
                htmlFor="logs-user"
              >
                User
              </label>

              <input
                id="logs-user"
                type="text"
                placeholder="Search user..."
                value={filters.user}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    user: e.target.value
                  })
                }
              />

            </div>

            <div className="logs-filter-group">

              <label
                className="logs-filter-label"
                htmlFor="logs-role"
              >
                Role
              </label>

              <select
                id="logs-role"
                value={filters.role}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    role: e.target.value
                  })
                }
              >
                <option>All Roles</option>
                <option>Admin</option>
                <option>Staff</option>
              </select>

            </div>

            <div className="logs-filter-group">

              <label
                className="logs-filter-label"
                htmlFor="logs-action"
              >
                Action
              </label>

              <select
                id="logs-action"
                value={filters.action}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    action: e.target.value
                  })
                }
              >

                <option>All Actions</option>

                {[
                  "Login",
                  "Logout",
                  "Create User",
                  "Update User",
                  "Archive User",
                  "Restore User",
                  "Create Appointment",
                  "Confirm Downpayment",
                  "Cancel Appointment"
                ].map(action => (
                  <option key={action}>
                    {action}
                  </option>
                ))}

              </select>

            </div>

            <div className="logs-filter-actions">

              <button
                type="button"
                className="logs-btn-search"
                disabled={loading}
                onClick={() => {
                  setAppliedFilters({
                    ...filters
                  });

                  setPage(1);
                }}
              >
                Search
              </button>

              <button
                type="button"
                className="logs-btn-reset"
                disabled={loading}
                onClick={() => {
                  const reset = {
                    user: "",
                    role: "All Roles",
                    action: "All Actions"
                  };

                  setFilters(reset);
                  setAppliedFilters(reset);
                  setPage(1);
                }}
              >
                Reset
              </button>

            </div>

          </div>

        </div>

        {/* LOGS TABLE */}

        <div
          className="logs-table"
          aria-busy={loading}
        >

          <div className="logs-table-header">
            <span>#</span>
            <span>User</span>
            <span>Role</span>
            <span>Action</span>
            <span>Description</span>
            <span>Date / Time</span>
          </div>

          {loading ? (

            <div
              className="logs-empty logs-loading"
              role="status"
            >
              Loading logs...
            </div>

          ) : logsError ? (

            <div
              className="logs-empty logs-error"
              role="alert"
            >
              {logsError}
            </div>

          ) : logs.length === 0 ? (

            <div className="logs-empty">
              No logs found.
            </div>

          ) : (

            logs.map((log, i) => {

              const roleKey = String(
                log.role || ""
              ).trim().toLowerCase();

              const actionKey = String(
                log.action || ""
              )
                .trim()
                .toLowerCase()
                .replaceAll(" ", "-");

              const knownRoles = [
                "patient",
                "staff",
                "dentist",
                "admin"
              ];

              const knownActions = [
                "login",
                "logout",
                "create",
                "update",
                "delete",
                "archive",
                "restore",
                "create-user",
                "update-user",
                "archive-user",
                "restore-user",
                "create-appointment"
              ];

              return (

                <div
                  key={log.id}
                  className="logs-table-row"
                >

                  <span className="log-number">
                    {(page - 1) * PAGE_SIZE + i + 1}
                  </span>

                  <span className="logs-link">
                    {log.user_name}
                  </span>

                  <span>

                    <span
                      className={`log-role-badge log-role-${
                        knownRoles.includes(roleKey)
                          ? roleKey
                          : "default"
                      }`}
                    >
                      {log.role || "—"}
                    </span>

                  </span>

                  <span>

                    <span
                      className={`log-badge log-badge-${
                        knownActions.includes(actionKey)
                          ? actionKey
                          : "default"
                      }`}
                    >
                      {log.action || "—"}
                    </span>

                  </span>

                  <span className="logs-description">
                    {log.description || "—"}
                  </span>

                  <span className="logs-text-muted">
                    {new Date(
                      log.created_at
                    ).toLocaleString()}
                  </span>

                </div>

              );

            })

          )}

        </div>

        {/* PAGINATION */}

        <div className="logs-footer">

          <span className="logs-page-info">

            {loading
              ? "Loading records..."
              : logsError
                ? "Unable to display records"
                : total > 0
                  ? `Showing ${pageStart}–${pageEnd} of ${total} logs`
                  : "No logs"
            }

          </span>

          <div className="logs-pagination">

            <button
              type="button"
              aria-label="Previous page"
              className={`logs-pagination-btn ${
                page === 1
                  ? "logs-pagination-disabled"
                  : ""
              }`}
              disabled={page === 1 || loading}
              onClick={() =>
                setPage(page - 1)
              }
            >
              ‹
            </button>

            {pageNumbers.map(number => (

              <button
                type="button"
                key={number}
                aria-current={
                  page === number
                    ? "page"
                    : undefined
                }
                className={`logs-pagination-btn ${
                  page === number
                    ? "logs-pagination-active"
                    : ""
                }`}
                disabled={loading}
                onClick={() =>
                  setPage(number)
                }
              >
                {number}
              </button>

            ))}

            <button
              type="button"
              aria-label="Next page"
              className={`logs-pagination-btn ${
                page >= totalPages
                  ? "logs-pagination-disabled"
                  : ""
              }`}
              disabled={
                page >= totalPages || loading
              }
              onClick={() =>
                setPage(page + 1)
              }
            >
              ›
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Logs;