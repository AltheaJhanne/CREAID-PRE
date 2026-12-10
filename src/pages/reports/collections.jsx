import { useEffect, useState } from "react";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../styles/collections.css";
import {
  getCollectionsReportApi
} from "../../api/reports";

const PAGE_SIZE = 20;

function Collections() {
  
  const [filters, setFilters] = useState({
    associates: "All Associates",
    clinic: "All Clinics",
    laboratory: "All Laboratories",
    paymentType: "All Payment Types",
    from: "",
    to: "",
    patient: "",
  });

const [rows, setRows] = useState([]);
const [totalAmount, setTotalAmount] = useState("₱0.00");
const [rowsCount, setRowsCount] = useState(0);
const [currentPage, setCurrentPage] = useState(1);

const [loadingCollections, setLoadingCollections] = useState(true);
const [collectionError, setCollectionError] = useState("");

const totalPages = Math.ceil(rows.length / PAGE_SIZE) || 1;

  const renderPagination = () =>
{
  const pages = [];
  const range = [];

  for (let i = 1; i <= totalPages; i++)
  {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= currentPage - 1 && i <= currentPage + 1)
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
          className="col-page-ellipsis"
        >
          …
        </span>
      );
    }

    pages.push(
      <button
        key={page}
        className={`col-page-btn${currentPage === page ? " col-page-active" : ""}`}
        onClick={() => setCurrentPage(page)}
        disabled={loadingCollections}
      >
        {page}
      </button>
    );

    prev = page;
  }

  return pages;
};

  useEffect(() =>
{
  loadCollections();
}, []);


function handleExportReport() {
  if (rows.length === 0) {
    alert("No collection records available to export.");
    return;
  }

  const headers = [
    "Date",
    "Patient",
    "Clinic",
    "Payment Type",
    "Reference Number",
    "Amount (PHP)",
    "Remarks"
  ];

  const escapeCSV = (value) => {
    let text = String(value ?? "");

    // Prevent spreadsheet formula injection
    if (/^[\s]*[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  const csvRows = rows.map((row) => [
    row.date,
    row.patient,
    row.clinic,
    row.paymentType,
    row.referenceNo,
    Number(row.amount || 0),
    row.remarks
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...csvRows.map((row) => row.map(escapeCSV).join(","))
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download =
    `DentConnect_Collections_${new Date().toISOString().slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}


async function loadCollections()
{
  setLoadingCollections(true);
  setCollectionError("");

  try
  {
    const response =
      await getCollectionsReportApi(
        filters
      );

    setRows(
      response.collections || []
    );

    setTotalAmount(
      `₱ ${Number(
        response.totalAmount || 0
      ).toLocaleString()}`
    );

    setRowsCount(
      response.rowsCount || 0
    );

    setCurrentPage(1);
  }
  catch(error)
  {
    console.error(error);

    setCollectionError(
      "Unable to load collection records. Please try again."
    );
  }
  finally
  {
    setLoadingCollections(false);
  }
}

function getRemarkClass(value)
{
  const remark = String(value ?? "")
    .trim()
    .toLowerCase();

  if (["paid", "completed", "settled"].includes(remark))
  {
    return "remark-success";
  }

  if (
    ["partial", "partially paid", "partial payment"]
      .includes(remark)
  )
  {
    return "remark-warning";
  }

  if (
    ["unpaid", "failed", "rejected", "cancelled"]
      .includes(remark)
  )
  {
    return "remark-danger";
  }

  if (["refunded", "refund"].includes(remark))
  {
    return "remark-info";
  }

  return "remark-neutral";
}

const pageStart = (currentPage - 1) * PAGE_SIZE;

const visibleRows = rows.slice(
  pageStart,
  pageStart + PAGE_SIZE
);

    return (
  <div className="dashboard-content">
    <div className="col-root">

      {/* PAGE HEADER */}

      <div className="col-page-header">
        <div>
          <h2>Collections Report</h2>

          <p className="col-page-subtitle">
            Detailed clinics and laboratories collection reports.
          </p>
        </div>
      </div>

      <div className="col-page-container">

        {/* FILTERS */}

        <div className="col-filter-container">

          {/* FILTER ROW 1 */}

          <div className="col-filter-row">

            <div className="col-filter-group col-filter-grow">
              <label className="col-filter-label">
                Patient
              </label>

              <input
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

            <div className="col-filter-group">
              <label className="col-filter-label">
                Associates
              </label>

              <select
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

            <div className="col-filter-group">
              <label className="col-filter-label">
                Clinic
              </label>

              <select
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

            <div className="col-filter-group">
              <label className="col-filter-label">
                Laboratory
              </label>

              <select
                value={filters.laboratory}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    laboratory: e.target.value
                  })
                }
              >
                <option>All Laboratories</option>
              </select>
            </div>

            <div className="col-filter-group">
              <label className="col-filter-label">
                Payment Type
              </label>

              <select
                value={filters.paymentType}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    paymentType: e.target.value
                  })
                }
              >
                <option>All Payment Types</option>
                <option value="cash">Cash</option>
                <option value="gcash">GCash</option>
                <option value="visa">Visa</option>
                <option value="mastercard">Mastercard</option>
              </select>
            </div>

          </div>

          {/* FILTER ROW 2 */}

          <div className="col-filter-row">

            <div className="col-filter-group">
              <label className="col-filter-label">
                Date From
              </label>

              <input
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

            <div className="col-filter-group">
              <label className="col-filter-label">
                Date To
              </label>

              <input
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
              className="col-btn-show"
              onClick={loadCollections}
              disabled={loadingCollections}
            >
              {loadingCollections
                ? "Loading…"
                : "Show Report"}
            </button>

            <button
              type="button"
              className="col-btn-export"
              onClick={handleExportReport}
              disabled={
                loadingCollections ||
                Boolean(collectionError) ||
                rows.length === 0
              }
            >
              <i
                className="bi bi-download"
                aria-hidden="true"
              ></i>

              Export Report
            </button>

          </div>

        </div>

        {/* REPORT SUMMARY */}

        <div className="col-meta-row">

          <span className="col-meta-item">
            Total Collected:{" "}
            <strong>
              {loadingCollections || collectionError
                ? "—"
                : totalAmount}
            </strong>
          </span>

          <span className="col-meta-item">
            Rows Count:{" "}
            <strong>
              {loadingCollections || collectionError
                ? "—"
                : rowsCount}
            </strong>
          </span>

        </div>

        {/* COLLECTIONS TABLE */}

        <div className="col-table-wrap">

          <div className="col-th">
            <span>Date</span>
            <span>Patient</span>
            <span>Clinic</span>
            <span>Payment Type</span>
            <span>Reference #</span>
            <span>Amount</span>
            <span>Remarks</span>
          </div>

          {loadingCollections ? (

            <div
              className="col-empty col-loading"
              role="status"
            >
              Loading collection records…
            </div>

          ) : collectionError ? (

            <div
              className="col-error"
              role="alert"
            >
              {collectionError}
            </div>

          ) : visibleRows.length === 0 ? (

            <div className="col-empty">
              No records found.
            </div>

          ) : (

            visibleRows.map((row, i) => (

              <div
                key={pageStart + i}
                className="col-td"
              >

                <span title={row.date}>
                  {row.date}
                </span>

                <span title={row.patient}>
                  {row.patient}
                </span>

                <span title={row.clinic}>
                  {row.clinic}
                </span>

                <span title={row.paymentType}>
                  {row.paymentType}
                </span>

                <span title={row.referenceNo}>
                  {row.referenceNo}
                </span>

                <span>
                  ₱ {Number(
                    row.amount || 0
                  ).toLocaleString()}
                </span>

                <span>
                  <span
                    className={`collection-remark-badge ${getRemarkClass(row.remarks)}`}
                    title={row.remarks ?? "-"}
                  >
                    {row.remarks ?? "-"}
                  </span>
                </span>

              </div>

            ))

          )}

        </div>

        {/* PAGINATION */}

        <div className="col-pagination">

          <span className="col-page-info">

            {loadingCollections
              ? "Loading records…"
              : collectionError
                ? "Unable to load records"
                : rows.length > 0
                  ? `Showing ${pageStart + 1}–${Math.min(
                      pageStart + PAGE_SIZE,
                      rows.length
                    )} of ${rows.length}`
                  : "No records"}

          </span>

          <div className="col-page-controls">

            <button
              type="button"
              className={`col-page-btn${currentPage === 1 ? " col-page-disabled" : ""}`}
              onClick={() =>
                currentPage > 1 &&
                setCurrentPage(currentPage - 1)
              }
              disabled={
                currentPage === 1 ||
                loadingCollections ||
                Boolean(collectionError)
              }
              aria-label="Previous page"
            >
              ‹
            </button>

            {!collectionError && renderPagination()}

            <button
              type="button"
              className={`col-page-btn${currentPage >= totalPages ? " col-page-disabled" : ""}`}
              onClick={() =>
                currentPage < totalPages &&
                setCurrentPage(currentPage + 1)
              }
              disabled={
                currentPage >= totalPages ||
                loadingCollections ||
                Boolean(collectionError)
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

export default Collections;