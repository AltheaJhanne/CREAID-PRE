import { useEffect, useState } from "react";
import "../../styles/appointmentReport.css";
import {
  getAppointmentsReportApi
} from "../../api/reports";

const PAGE_SIZE = 10;

function formatDateTime(value)
{
  if (!value) return "—";

  const text = String(value).trim();

  const match = text.match(
    /^(?:(.*?)[\sT]+)?(\d{1,2}):(\d{2})(?::\d{2})?(?:\.\d+)?\s*([AaPp][Mm])?(?:Z|[+-]\d{2}:?\d{2})?$/
  );

  if (!match) return text;

  const datePart = (match[1] || "").trim();
  const minutes = match[3];
  const meridiem = match[4];

  let hour = Number(match[2]);

  if (meridiem)
  {
    const isPm = meridiem.toLowerCase() === "pm";

    if (isPm && hour < 12) hour += 12;
    if (!isPm && hour === 12) hour = 0;
  }

  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  const time = `${hour12}:${minutes} ${suffix}`;

  return datePart ? `${datePart} ${time}` : time;
}

function AppointmentsReport() {
  const [filters, setFilters] = useState({
    associates: "All Associates",
    clinic: "All Clinics",
    status: "All",
    from: "",
    to: "",
    patient: "",
  });

  const [rows, setRows] = useState([]);
  const [rowsCount, setRowsCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const [loadingAppointments, setLoadingAppointments] =
    useState(true);

  const [reportError, setReportError] =
    useState("");

  useEffect(() =>
{
  loadAppointments();
}, []);

async function loadAppointments()
{
  setLoadingAppointments(true);
  setReportError("");

  try
  {
    const response =
      await getAppointmentsReportApi(
        filters
      );

    setRows(
      response.appointments || []
    );

    setRowsCount(
      response.rowsCount || 0
    );

    setCurrentPage(1);
  }
  catch(error)
  {
    console.error(error);

    setReportError(
      "Unable to load appointment records. Please try again."
    );
  }
  finally
  {
    setLoadingAppointments(false);
  }
}

  const totalPages =
    Math.ceil(rows.length / PAGE_SIZE) || 1;

  const pageStart =
    (currentPage - 1) * PAGE_SIZE;

  const visibleRows =
    rows.slice(pageStart, pageStart + PAGE_SIZE);

    const renderPagination = () =>
  {
    const pages = [];
    const range = [];

    for (let i = 1; i <= totalPages; i++)
    {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - 1 &&
         i <= currentPage + 1)
      )
      {
        range.push(i);
      }
    }

    let prev = null;

    for (const page of range)
    {
      if (prev !== null && page - prev > 1)
      {
        pages.push(
          <span
            key={`e-${page}`}
            className="appoint-page-ellipsis"
          >
            …
          </span>
        );
      }

      pages.push(
        <button
          key={page}
          className={`appoint-page-btn${
            currentPage === page
              ? " appoint-page-active"
              : ""
          }`}
          onClick={() => setCurrentPage(page)}
          disabled={loadingAppointments || !!reportError}
          aria-current={
            currentPage === page ? "page" : undefined
          }
        >
          {page}
        </button>
      );

      prev = page;
    }

    return pages;
  };

    const getStatusBadge = (status) =>
  {
    const s = (status || "").trim().toLowerCase();

    if (s === "scheduled")
    {
      return (
        <span className="appoint-badge appoint-badge-confirmed">
          Scheduled
        </span>
      );
    }

    if (s === "completed")
    {
      return (
        <span className="appoint-badge appoint-badge-finished">
          Completed
        </span>
      );
    }

    if (s === "cancelled")
    {
      return (
        <span className="appoint-badge appoint-badge-cancelled">
          Cancelled
        </span>
      );
    }

    if (s === "pending_verification")
    {
      return (
        <span className="appoint-badge appoint-badge-pending">
          Pending Verification
        </span>
      );
    }

    if (s === "no_show")
    {
      return (
        <span className="appoint-badge appoint-badge-cancelled">
          No Show
        </span>
      );
    }

    if (s === "rejected")
    {
      return (
        <span className="appoint-badge appoint-badge-cancelled">
          Rejected
        </span>
      );
    }

    return (
      <span className="appoint-badge appoint-badge-pending">
        {status}
      </span>
    );
  };

    return (
    <div className="dashboard-content">
      <div className="appoint-root">

        {/* PAGE HEADER */}

        <div className="appoint-page-header">
          <div>
            <h2>Patient Appointments Report</h2>

            <p className="appoint-page-subtitle">
              Detailed clinics' appointment report.
            </p>
          </div>
        </div>

        <div className="appoint-page-container">

          {/* FILTERS */}

          <div className="appoint-filter-container">

            {/* FILTER ROW 1 */}

            <div className="appoint-filter-row">

              <div className="appoint-filter-group appoint-filter-grow">
                <label
                  className="appoint-filter-label"
                  htmlFor="appoint-patient"
                >
                  Patient
                </label>

                <input
                  id="appoint-patient"
                  type="text"
                  placeholder="Search here…"
                  value={filters.patient}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      patient: e.target.value
                    })
                  }
                />
              </div>

              <div className="appoint-filter-group">
                <label
                  className="appoint-filter-label"
                  htmlFor="appoint-associates"
                >
                  Associates
                </label>

                <select
                  id="appoint-associates"
                  value={filters.associates}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      associates: e.target.value
                    })
                  }
                >
                  <option>All Associates</option>
                </select>
              </div>

              <div className="appoint-filter-group">
                <label
                  className="appoint-filter-label"
                  htmlFor="appoint-clinic"
                >
                  Clinic
                </label>

                <select
                  id="appoint-clinic"
                  value={filters.clinic}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      clinic: e.target.value
                    })
                  }
                >
                  <option>All Clinics</option>
                  <option>Hagonoy</option>
                  <option>Paombong</option>
                </select>
              </div>

              <div className="appoint-filter-group">
                <label
                  className="appoint-filter-label"
                  htmlFor="appoint-status"
                >
                  Status
                </label>

                <select
                  id="appoint-status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      status: e.target.value
                    })
                  }
                >
                  <option value="All">
                    All
                  </option>

                  <option value="scheduled">
                    Scheduled
                  </option>

                  <option value="completed">
                    Completed
                  </option>

                  <option value="cancelled">
                    Cancelled
                  </option>

                  <option value="pending_verification">
                    Pending Verification
                  </option>

                  <option value="no_show">
                    No Show
                  </option>

                  <option value="rejected">
                    Rejected
                  </option>
                </select>
              </div>

            </div>

            {/* FILTER ROW 2 */}

            <div className="appoint-filter-row">

              <div className="appoint-filter-group">
                <label
                  className="appoint-filter-label"
                  htmlFor="appoint-from"
                >
                  Date From
                </label>

                <input
                  id="appoint-from"
                  type="date"
                  value={filters.from}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      from: e.target.value
                    })
                  }
                />
              </div>

              <div className="appoint-filter-group">
                <label
                  className="appoint-filter-label"
                  htmlFor="appoint-to"
                >
                  Date To
                </label>

                <input
                  id="appoint-to"
                  type="date"
                  value={filters.to}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      to: e.target.value
                    })
                  }
                />
              </div>

              <button
                type="button"
                className="appoint-btn-show"
                onClick={loadAppointments}
                disabled={loadingAppointments}
              >
                {loadingAppointments
                  ? "Loading…"
                  : "Show Report"}
              </button>

            </div>
          </div>

          {/* APPOINTMENTS TABLE */}

          <div
            className="appoint-table-wrap"
            role="table"
            aria-label="Patient appointments report"
            aria-busy={loadingAppointments}
          >

            {/* TABLE HEADER */}

            <div className="appoint-th" role="row">
              <span role="columnheader">
                Appointment Date/Time
              </span>

              <span role="columnheader">
                Patient
              </span>

              <span role="columnheader">
                Clinic
              </span>

              <span role="columnheader">
                Associate
              </span>

              <span role="columnheader">
                Appointment Reason
              </span>

              <span role="columnheader">
                Status
              </span>
            </div>

            {/* TABLE CONTENT */}

            {loadingAppointments ? (

              <div
                className="appoint-empty appoint-loading"
                role="status"
              >
                Loading appointment records…
              </div>

            ) : reportError ? (

              <div
                className="appoint-error"
                role="alert"
              >
                {reportError}
              </div>

            ) : visibleRows.length === 0 ? (

              <div className="appoint-empty">
                No records found.
              </div>

            ) : (

              visibleRows.map((row, i) => (

                <div
                  key={pageStart + i}
                  className="appoint-td"
                  role="row"
                >

                  <span
                    role="cell"
                    title={formatDateTime(row.dateTime)}
                  >
                    {formatDateTime(row.dateTime)}
                  </span>

                  <span
                    role="cell"
                    title={row.patient}
                  >
                    {row.patient}
                  </span>

                  <span
                    role="cell"
                    title={row.clinic}
                  >
                    {row.clinic}
                  </span>

                  <span
                    role="cell"
                    title={row.associate}
                  >
                    {row.associate}
                  </span>

                  <span
                    role="cell"
                    title={row.reason}
                  >
                    {row.reason}
                  </span>

                  <span
                    role="cell"
                    title={row.status}
                  >
                    {getStatusBadge(row.status)}
                  </span>

                </div>

              ))

            )}

          </div>

          {/* PAGINATION */}

          <div className="appoint-pagination">

            <span
              className="appoint-page-info"
              aria-live="polite"
            >
              {loadingAppointments

                ? "Loading records…"

                : reportError

                  ? "Report unavailable"

                  : rows.length > 0

                    ? `Showing ${pageStart + 1}–${Math.min(
                        pageStart + PAGE_SIZE,
                        rows.length
                      )} of ${rows.length}${
                        rowsCount > rows.length
                          ? ` loaded (${rowsCount} total reported)`
                          : ""
                      }`

                    : "No records"
              }
            </span>

            <div className="appoint-page-controls">

              <button
                type="button"
                className={`appoint-page-btn${
                  currentPage === 1
                    ? " appoint-page-disabled"
                    : ""
                }`}
                onClick={() =>
                  currentPage > 1 &&
                  setCurrentPage(currentPage - 1)
                }
                disabled={
                  currentPage === 1 ||
                  loadingAppointments ||
                  !!reportError
                }
                aria-label="Previous page"
              >
                ‹
              </button>

              {renderPagination()}

              <button
                type="button"
                className={`appoint-page-btn${
                  currentPage >= totalPages
                    ? " appoint-page-disabled"
                    : ""
                }`}
                onClick={() =>
                  currentPage < totalPages &&
                  setCurrentPage(currentPage + 1)
                }
                disabled={
                  currentPage >= totalPages ||
                  loadingAppointments ||
                  !!reportError
                }
                aria-label="Next page"
              >
                ›
              </button>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default AppointmentsReport;