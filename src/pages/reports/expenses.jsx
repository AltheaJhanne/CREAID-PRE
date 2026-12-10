import { useEffect, useState } from "react";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../../styles/expenses.css";
import {
  getExpensesApi,
  createExpenseApi,
  updateExpenseApi,
  deleteExpenseApi,
  archiveExpenseApi
} from "../../api/expenses";


const PAGE_SIZE = 10;

function Expenses()
{
  const [clinicFilter, setClinicFilter] =
  useState("All");
  const [expenses, setExpenses] =
    useState([]);

  const [search, setSearch] =
    useState("");

const [loadingExpenses, setLoadingExpenses] =
    useState(true);

const [currentPage, setCurrentPage] =
    useState(1);

  const today = new Date();

const [selectedMonth, setSelectedMonth] =
  useState(
    today.getMonth() + 1
  );

const [selectedYear, setSelectedYear] =
  useState(
    today.getFullYear()
  );

  const [showModal, setShowModal] =
    useState(false);

  const [editingExpense,
  setEditingExpense] =
  useState(null);

  const [form, setForm] =
useState({
  expense_name: "",
  expense_type: "expense",
  frequency: "one_time",
  category: "Supplies",
  amount: "",
  branch_id: "Hagonoy",
  expense_date:
    new Date()
      .toISOString()
      .split("T")[0],
  notes: ""
});

  useEffect(() =>
  {
    loadExpenses();
  }, []);

  async function loadExpenses()
{
  setLoadingExpenses(true);

  try
  {
    const response =
      await getExpensesApi();

    setExpenses(
      response.expenses || []
    );
  }
  catch(error)
  {
    console.error(error);
  }
  finally
  {
    setLoadingExpenses(false);
  }
}

  async function handleAdd()
{
  try
  {
    if(editingExpense)
    {
      await updateExpenseApi(
        editingExpense.id,
        form
      );
    }
    else
    {
      await createExpenseApi(
        form
      );
    }

    setShowModal(false);

    setEditingExpense(null);

    setForm({
      expense_name: "",
      expense_type: "expense",
      frequency: "one_time",
      category: "Supplies",
      amount: "",
      branch_id: "Hagonoy",
      expense_date:
        new Date()
          .toISOString()
          .split("T")[0],
      notes: ""
    });

    loadExpenses();
  }
  catch(error)
  {
    console.error(error);
  }
}

async function
handleArchive(id)
{
  if(
    !window.confirm(
      "Archive this record?"
    )
  )
  {
    return;
  }

  try
  {
    await archiveExpenseApi(
      id
    );

    loadExpenses();
  }
  catch(error)
  {
    console.error(error);
  }
}

  async function handleDelete(id)
  {
    if(
      !window.confirm(
        "Delete expense?"
      )
    )
    {
      return;
    }

    try
    {
      await deleteExpenseApi(id);

      loadExpenses();
    }
    catch(error)
    {
      console.error(error);
    }
  }

  const filteredExpenses =
  expenses.filter(expense =>
  {

    const matchesClinic =
    clinicFilter === "All" ||
    expense.branch_id === clinicFilter;

    const expenseDate =
      new Date(
        expense.expense_date
      );

    const matchesMonth =
      expenseDate.getMonth() + 1 ===
      Number(selectedMonth);

    const matchesYear =
      expenseDate.getFullYear() ===
      Number(selectedYear);

    const matchesSearch =
      expense.expense_name
        ?.toLowerCase()
        .includes(
          search.toLowerCase()
        );

    return (
  matchesMonth &&
  matchesYear &&
  matchesSearch &&
  matchesClinic
);
  });

  const totalExpenses =
  filteredExpenses
    .filter(
      expense =>
        expense.expense_type ===
        "expense"
    )
    .reduce(
      (sum, expense) =>
        sum +
        Number(
          expense.amount || 0
        ),
      0
    );

const totalBills =
  filteredExpenses
    .filter(
      expense =>
        expense.expense_type ===
        "bill"
    )
    .reduce(
      (sum, expense) =>
        sum +
        Number(
          expense.amount || 0
        ),
      0
    );

const operatingCost =
  totalExpenses +
  totalBills;

    const expenseItems = filteredExpenses.filter(e => e.expense_type === "expense");
  const billItems = filteredExpenses.filter(e => e.expense_type === "bill");
  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / PAGE_SIZE));
  const paginatedExpenses = filteredExpenses.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => { setCurrentPage(1); }, [clinicFilter, search, selectedMonth, selectedYear]);
  useEffect(() => { if (currentPage > totalPages) setCurrentPage(totalPages); }, [currentPage, totalPages]);

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(n => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1)
    .reduce((acc, n, idx, arr) => {
      if (idx > 0 && n - arr[idx - 1] > 1) acc.push("...");
      acc.push(n);
      return acc;
    }, []);

  return (
    <div className="exp-content">
      <div className="exp-page-header">
        <h2>Expenses & Bills</h2>
      </div>

      <div className="exp-page-container">

        <div className="exp-toolbar">
          <div className="exp-search-wrap">
            <i className="bi bi-search exp-search-icon" aria-hidden="true" />
            <input type="text" className="exp-search-input" placeholder="Search expense or bill..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <select className="exp-select" aria-label="Clinic" value={clinicFilter} onChange={(e) => setClinicFilter(e.target.value)}>
            <option value="All">All Clinics</option>
            <option value="Hagonoy">Hagonoy</option>
            <option value="Paombong">Paombong</option>
          </select>

    <label htmlFor="expense-month">Month</label>
    <select className="exp-select"
      id="expense-month"
      value={selectedMonth}
      onChange={(e) => setSelectedMonth(e.target.value)}
    >
      <option value="1">January</option>
      <option value="2">February</option>
      <option value="3">March</option>
      <option value="4">April</option>
      <option value="5">May</option>
      <option value="6">June</option>
      <option value="7">July</option>
      <option value="8">August</option>
      <option value="9">September</option>
      <option value="10">October</option>
      <option value="11">November</option>
      <option value="12">December</option>
    </select>

    <label htmlFor="expense-year">Year</label>
    <select className="exp-select"
      id="expense-year"
      value={selectedYear}
      onChange={(e) => setSelectedYear(e.target.value)}
    >
      <option value="2025">2025</option>
      <option value="2026">2026</option>
      <option value="2027">2027</option>
    </select>

          <button type="button" className="exp-btn-add" onClick={() => { setEditingExpense(null); setShowModal(true); }}>
            <i className="bi bi-plus-lg" aria-hidden="true" />
            Add Expense
          </button>
        </div>

        <div className="exp-metrics">
          <div className="exp-metric-card">
            <div className="exp-mc-label">Total Expenses</div>
            <div className="exp-mc-value">₱{totalExpenses.toLocaleString()}</div>
            <div className="exp-mc-sub">{expenseItems.length} expense records</div>
          </div>

          <div className="exp-metric-card">
            <div className="exp-mc-label">Total Bills</div>
            <div className="exp-mc-value">₱{totalBills.toLocaleString()}</div>
            <div className="exp-mc-sub">{billItems.length} bill records</div>
          </div>

          <div className="exp-metric-card">
            <div className="exp-mc-label">Operating Cost</div>
            <div className="exp-mc-value">₱{operatingCost.toLocaleString()}</div>
            <div className="exp-mc-sub">Expenses + bills</div>
          </div>
        </div>

        <div className="exp-table">
          <div className="exp-table-header">
            <span>Name</span>
            <span>Type</span>
            <span>Frequency</span>
            <span>Category</span>
            <span>Branch</span>
            <span>Date</span>
            <span>Amount</span>
            <span></span>
          </div>

          {loadingExpenses ? (
            <div className="exp-empty"><span className="exp-loading" role="status">Loading expenses...</span></div>
          ) : paginatedExpenses.length === 0 ? (
            <div className="exp-empty">No expenses found.</div>
          ) : (
            paginatedExpenses.map((expense) => (
              <div key={expense.id} className="exp-table-row">
                <span className="exp-name-text">{expense.expense_name}</span>
                <span className={`exp-pill exp-pill-${(expense.expense_type || "expense").toLowerCase()}`}>{expense.expense_type === "bill" ? "Bill" : expense.expense_type === "expense" ? "Expense" : expense.expense_type}</span>
                <span>{expense.frequency === "monthly" ? "Monthly" : expense.frequency === "one_time" ? "One Time" : expense.frequency}</span>
                <span>{expense.category || "—"}</span>
                <span>{expense.branch_id || "—"}</span>
                <span>{expense.expense_date}</span>
                <span className="exp-amount-text">₱{Number(expense.amount).toLocaleString()}</span>
                <span className="exp-row-actions">
                  <button type="button" className="exp-icon-btn exp-icon-edit" title="Edit" aria-label="Edit expense" onClick={() => { setEditingExpense(expense); setForm({ ...expense }); setShowModal(true); }}>
                    <i className="bi bi-pencil-square" aria-hidden="true" />
                  </button>
                  <button type="button" className="exp-icon-btn exp-icon-archive" title="Archive" aria-label="Archive expense" onClick={() => handleArchive(expense.id)}>
                    <i className="bi bi-archive" aria-hidden="true" />
                  </button>
                </span>
              </div>
            ))
          )}
        </div>

        <div className="exp-pagination">
          <span className="exp-pagination-info">
            {filteredExpenses.length > 0 ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filteredExpenses.length)} of ${filteredExpenses.length}` : "No expenses"}
          </span>

          <div className="exp-pagination-controls">
            <button type="button" className="exp-page-btn" disabled={currentPage === 1 || loadingExpenses} onClick={() => setCurrentPage(currentPage - 1)}>‹</button>

            {pageNumbers.map((item, idx) =>
              item === "..." ? (
                <span key={`ellipsis-${idx}`} className="exp-page-ellipsis">…</span>
              ) : (
                <button key={item} type="button" className={`exp-page-btn ${currentPage === item ? "exp-page-active" : ""}`} disabled={loadingExpenses} onClick={() => setCurrentPage(item)}>{item}</button>
              )
            )}

            <button type="button" className="exp-page-btn" disabled={currentPage >= totalPages || loadingExpenses} onClick={() => setCurrentPage(currentPage + 1)}>›</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="exp-modal-overlay" onClick={() => { setShowModal(false); setEditingExpense(null); }}>
          <div className="exp-modal" onClick={(e) => e.stopPropagation()}>

            <div className="exp-modal-header">
              <h3>{editingExpense ? "Edit Expense / Bill" : "Add Expense / Bill"}</h3>
            </div>

            <div className="exp-modal-body">
              <div className="exp-details-card">

                <section className="exp-details-section">
                  <div className="exp-details-heading">
                    <div className="exp-details-heading-title">
                      <span className="exp-details-icon"><i className="bi bi-receipt" aria-hidden="true" /></span>
                      <h4>Expense Information</h4>
                    </div>
                  </div>

                  <div className="exp-details-content">
                    <div className="exp-form-grid">
                      <div className="exp-field exp-field-span-2">
                        <label htmlFor="exp-name">Expense / Bill Name</label>
                        <input id="exp-name" className="exp-modal-input" placeholder="e.g. Electric Bill June" value={form.expense_name} onChange={(e) => setForm({ ...form, expense_name: e.target.value })} />
                      </div>

                      <div className="exp-field">
                        <label htmlFor="exp-type">Type</label>
                        <select id="exp-type" className="exp-modal-input" value={form.expense_type} onChange={(e) => setForm({ ...form, expense_type: e.target.value })}>
                          <option value="expense">Expense</option>
                          <option value="bill">Bill</option>
                        </select>
                      </div>

                      <div className="exp-field">
                        <label htmlFor="exp-frequency">Frequency</label>
                        <select id="exp-frequency" className="exp-modal-input" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                          <option value="one_time">One Time</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>

                      <div className="exp-field">
                        <label htmlFor="exp-category">Category</label>
                        <select id="exp-category" className="exp-modal-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                          <option>Supplies</option>
                          <option>Utilities</option>
                          <option>Equipment</option>
                          <option>Maintenance</option>
                          <option>Payroll</option>
                          <option>Marketing</option>
                          <option>Others</option>
                        </select>
                      </div>

                      <div className="exp-field">
                        <label htmlFor="exp-branch">Branch</label>
                        <select id="exp-branch" className="exp-modal-input" value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
                          <option value="Hagonoy">Hagonoy</option>
                          <option value="Paombong">Paombong</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="exp-details-section">
                  <div className="exp-details-heading">
                    <div className="exp-details-heading-title">
                      <span className="exp-details-icon"><i className="bi bi-cash-coin" aria-hidden="true" /></span>
                      <h4>Amount & Date</h4>
                    </div>
                  </div>

                  <div className="exp-details-content">
                    <div className="exp-form-grid">
                      <div className="exp-field">
                        <label htmlFor="exp-amount">Amount</label>
                        <input id="exp-amount" type="number" className="exp-modal-input" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                      </div>

                      <div className="exp-field">
                        <label htmlFor="exp-date">Date Recorded</label>
                        <input id="exp-date" type="date" className="exp-modal-input" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="exp-details-section">
                  <div className="exp-details-heading">
                    <div className="exp-details-heading-title">
                      <span className="exp-details-icon"><i className="bi bi-card-text" aria-hidden="true" /></span>
                      <h4>Notes</h4>
                    </div>
                  </div>

                  <div className="exp-details-content">
                    <div className="exp-field">
                      <label htmlFor="exp-notes">Optional notes</label>
                      <textarea id="exp-notes" className="exp-modal-input exp-modal-textarea" placeholder="Optional notes..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                    </div>
                  </div>
                </section>

              </div>
            </div>

            <div className="exp-modal-footer">
              <button type="button" className="exp-action exp-action-close" onClick={() => { setShowModal(false); setEditingExpense(null); }}>
                <i className="bi bi-x-lg" aria-hidden="true" />
                Cancel
              </button>

              <button type="button" className="exp-action exp-action-save" onClick={handleAdd}>
                <i className="bi bi-check-circle" aria-hidden="true" />
                {editingExpense ? "Update Expense" : "Save Expense"}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;