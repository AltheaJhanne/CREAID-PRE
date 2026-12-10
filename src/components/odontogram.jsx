
import { useEffect, useState, useRef } from "react";
import {
  getOdontogramApi,
  saveOdontogramApi
} from "../api/odontogram";

import "../styles/odontogram.css";

const UPPER_TEETH = [
  18, 17, 16, 15, 14, 13, 12, 11,
  21, 22, 23, 24, 25, 26, 27, 28
];

const LOWER_TEETH = [
  48, 47, 46, 45, 44, 43, 42, 41,
  31, 32, 33, 34, 35, 36, 37, 38
];

const CONDITIONS = [
  { value: "not_assessed", label: "Not Assessed", color: "#ffffff" },
  { value: "healthy", label: "Healthy", color: "#bbf7d0" },
  { value: "caries", label: "Caries", color: "#f87171" },
  { value: "missing", label: "Missing", color: "#cbd5e1" },
  { value: "filled", label: "Filled", color: "#60a5fa" },
  { value: "for_extraction", label: "For Extraction", color: "#fbbf24" },
  { value: "crown", label: "Crown", color: "#c084fc" },
  { value: "root_canal", label: "Root Canal", color: "#2dd4bf" },
  { value: "impacted", label: "Impacted", color: "#fb923c" },
  { value: "fractured", label: "Fractured", color: "#f472b6" }
];

const EMPTY_TOOTH = {
  condition: "not_assessed",
  notes: ""
};

function getToothName(number)
{
  const position = number % 10;

  const names = {
    1: "Central Incisor",
    2: "Lateral Incisor",
    3: "Canine",
    4: "First Premolar",
    5: "Second Premolar",
    6: "First Molar",
    7: "Second Molar",
    8: "Third Molar"
  };

  return names[position] || "Tooth";
}

function getQuadrant(number)
{
  const quadrant = Math.floor(number / 10);

  return {
    1: "Upper Right",
    2: "Upper Left",
    3: "Lower Left",
    4: "Lower Right"
  }[quadrant];
}

function Tooth({
  number,
  condition,
  selected,
  lower,
  onClick
})
{
  const position = number % 10;

  const color =
    CONDITIONS.find(
      item => item.value === condition
    )?.color || "#ffffff";

  const isMolar = position >= 6;
  const isPremolar = position === 4 || position === 5;

  let shape;

  if (isMolar)
  {
    shape =
      "M10 39 C7 31 8 24 11 10 " +
      "Q14 2 18 13 L23 28 " +
      "L29 10 Q33 2 36 14 " +
      "L39 39 Q47 48 42 61 " +
      "Q38 70 25 68 Q12 70 7 61 " +
      "Q2 48 10 39 Z";
  }
  else if (isPremolar)
  {
    shape =
      "M16 38 L19 12 Q25 0 30 12 " +
      "L34 38 Q43 47 39 60 " +
      "Q34 69 25 67 Q15 69 10 60 " +
      "Q6 47 16 38 Z";
  }
  else
  {
    shape =
      "M16 38 L20 10 Q25 0 30 10 " +
      "L34 38 Q39 45 37 59 " +
      "Q25 68 13 59 Q11 45 16 38 Z";
  }

  return (
    <button
      type="button"
      className={
        `odontogram-tooth ${
          selected ? "odontogram-tooth-selected" : ""
        }`
      }
      onClick={onClick}
      aria-pressed={selected}
      aria-label={
        `Tooth ${number}, ${
          CONDITIONS.find(
            item => item.value === condition
          )?.label || "Not Assessed"
        }`
      }
      title={`${number} - ${getToothName(number)}`}
    >
      {lower && (
        <span className="odontogram-tooth-number">
          {number}
        </span>
      )}

      <svg
        viewBox="0 0 50 76"
        className="odontogram-tooth-svg"
        aria-hidden="true"
      >
        <g
          transform={
            lower
              ? "translate(50 76) rotate(180)"
              : undefined
          }
        >
          <path
            d={shape}
            fill={color}
            stroke={selected ? "#db2777" : "#64748b"}
            strokeWidth={selected ? 2.5 : 1.5}
            strokeLinejoin="round"
          />

          <path
            d="M14 42 Q25 48 36 42"
            fill="none"
            stroke="#64748b"
            strokeWidth="0.8"
          />

          {(isMolar || isPremolar) && (
            <path
              d="M13 54 L37 54 M25 46 L25 64"
              fill="none"
              stroke="#64748b"
              strokeWidth="0.8"
              opacity="0.6"
            />
          )}

          {condition === "missing" && (
            <path
              d="M7 10 L43 68 M43 10 L7 68"
              stroke="#475569"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {condition === "for_extraction" && (
            <path
              d="M8 10 L42 68 M42 10 L8 68"
              stroke="#dc2626"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
        </g>
      </svg>

      {!lower && (
        <span className="odontogram-tooth-number">
          {number}
        </span>
      )}
    </button>
  );
}

export default function Odontogram({
  patientId,
  isGuest = false,
  readOnly = false
})
{
  // Remount when switching patients to prevent
  // one patient's chart from appearing under another.
  return (
    <OdontogramChart
      key={`${patientId}-${isGuest}`}
      patientId={patientId}
      isGuest={isGuest}
      readOnly={readOnly}
    />
  );
}

function OdontogramChart({
  patientId,
  isGuest,
  readOnly
})
{
  const [chartData, setChartData] = useState({});
  const [generalNotes, setGeneralNotes] = useState("");
  const [selectedTooth, setSelectedTooth] = useState(11);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const savingRef = useRef(false);
  const mountedRef = useRef(false);

  const editable =
    loaded && canEdit && !readOnly;

  const selectedData =
    chartData[selectedTooth] || EMPTY_TOOTH;

  useEffect(() =>
  {
    mountedRef.current = true;

    return () =>
    {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() =>
  {
    if (!patientId || isGuest)
    {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadChart()
    {
      setLoading(true);
      setLoaded(false);
      setCanEdit(false);
      setError("");
      setSuccess("");

      try
      {
        const response =
          await getOdontogramApi(patientId);

        if (!response.success)
        {
          throw new Error(
            response.message ||
            "Unable to load odontogram."
          );
        }

        if (cancelled) return;

        setChartData(
          response.odontogram?.chart_data || {}
        );

        setGeneralNotes(
          response.odontogram?.general_notes || ""
        );

        setUpdatedAt(
          response.odontogram?.updated_at || null
        );

        setCanEdit(response.canEdit === true);
        setDirty(false);
        setLoaded(true);
      }
      catch (err)
      {
        if (cancelled) return;

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load odontogram."
        );
      }
      finally
      {
        if (!cancelled)
        {
          setLoading(false);
        }
      }
    }

    loadChart();

    return () =>
    {
      cancelled = true;
    };
  }, [patientId, isGuest, reloadKey]);

  useEffect(() =>
  {
    if (!dirty) return;

    function warnBeforeUnload(event)
    {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      warnBeforeUnload
    );

    return () =>
    {
      window.removeEventListener(
        "beforeunload",
        warnBeforeUnload
      );
    };
  }, [dirty]);

  function updateTooth(field, value)
  {
    if (!editable || saving) return;

    setChartData(previous => ({
      ...previous,
      [selectedTooth]: {
        ...(previous[selectedTooth] || EMPTY_TOOTH),
        [field]: value
      }
    }));

    setDirty(true);
    setSuccess("");
  }

  async function handleSave()
  {
    if (
      !editable ||
      !patientId ||
      !dirty ||
      savingRef.current
    )
    {
      return;
    }

    savingRef.current = true;

    try
    {
      setSaving(true);
      setError("");
      setSuccess("");

      const response =
        await saveOdontogramApi(
          patientId,
          chartData,
          generalNotes
        );

      if (!response.success)
      {
        throw new Error(
          response.message ||
          "Failed to save odontogram."
        );
      }

      if (!mountedRef.current) return;

      setChartData(
        response.odontogram?.chart_data || chartData
      );

      setGeneralNotes(
        response.odontogram?.general_notes ??
        generalNotes
      );

      setUpdatedAt(
        response.odontogram?.updated_at || null
      );

      setDirty(false);

      setSuccess(
        "Odontogram saved successfully."
      );
    }
    catch (err)
    {
      if (!mountedRef.current) return;

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to save odontogram."
      );
    }
    finally
    {
      savingRef.current = false;

      if (mountedRef.current)
      {
        setSaving(false);
      }
    }
  }

  if (isGuest)
  {
    return (
      <div className="odontogram-empty">
        <h3>Guest Patient</h3>

        <p>
          Interactive odontograms are currently
          available for registered patients only.
        </p>
      </div>
    );
  }

  if (!patientId)
  {
    return (
      <div className="odontogram-empty">
        Select a patient to view their odontogram.
      </div>
    );
  }

  if (loading)
  {
    return (
      <div
        className="odontogram-loading"
        role="status"
      >
        <span className="odontogram-spinner" />
        Loading odontogram...
      </div>
    );
  }

  if (!loaded)
  {
    return (
      <div className="odontogram-empty">
        <h3>Unable to load odontogram</h3>

        <p role="alert">{error}</p>

        <button
          type="button"
          className="odontogram-secondary-btn"
          onClick={() =>
            setReloadKey(previous => previous + 1)
          }
        >
          Try Again
        </button>
      </div>
    );
  }

  const assessedCount =
    Object.values(chartData).filter(
      tooth => tooth.condition !== "not_assessed"
    ).length;

  return (
    <div className="odontogram-root">

      <div className="odontogram-header">
        <div>
          <h3>Dental Odontogram</h3>

          <p>
            Permanent Dentition · FDI Numbering
          </p>
        </div>

        <span
          className={
            `odontogram-mode ${
              editable ? "editable" : "readonly"
            }`
          }
        >
          {editable ? "Editable" : "View Only"}
        </span>
      </div>

      <div className="odontogram-summary">
        <span>
          {assessedCount} of 32 teeth assessed
        </span>

        {dirty && (
          <span className="odontogram-unsaved">
            Unsaved changes
          </span>
        )}
      </div>

      <div className="odontogram-chart-scroll">
        <div className="odontogram-chart">

          <div className="odontogram-directions">
            <span>Patient's Right</span>
            <span>Patient's Left</span>
          </div>

          <div className="odontogram-arch-label">
            Upper Arch (Maxillary)
          </div>

          <div className="odontogram-teeth-row">
            {UPPER_TEETH.map(number => (
              <Tooth
                key={number}
                number={number}
                condition={
                  chartData[number]?.condition ||
                  "not_assessed"
                }
                selected={selectedTooth === number}
                onClick={() => setSelectedTooth(number)}
              />
            ))}
          </div>

          <div className="odontogram-arch-divider" />

          <div className="odontogram-teeth-row">
            {LOWER_TEETH.map(number => (
              <Tooth
                key={number}
                number={number}
                lower
                condition={
                  chartData[number]?.condition ||
                  "not_assessed"
                }
                selected={selectedTooth === number}
                onClick={() => setSelectedTooth(number)}
              />
            ))}
          </div>

          <div className="odontogram-arch-label">
            Lower Arch (Mandibular)
          </div>

        </div>
      </div>

      <div className="odontogram-legend">
        {CONDITIONS.map(condition => (
          <div
            key={condition.value}
            className="odontogram-legend-item"
          >
            <span
              className="odontogram-color"
              style={{
                backgroundColor: condition.color
              }}
            />

            {condition.label}
          </div>
        ))}
      </div>

      <section className="odontogram-section">

        <div className="odontogram-section-header">
          <div>
            <h4>Tooth {selectedTooth}</h4>

            <p>
              {getQuadrant(selectedTooth)}
              {" · "}
              {getToothName(selectedTooth)}
            </p>
          </div>
        </div>

        <div className="odontogram-field">
          <label htmlFor="odontogram-condition">
            Dental Condition
          </label>

          <select
            id="odontogram-condition"
            value={selectedData.condition}
            disabled={!editable || saving}
            onChange={event =>
              updateTooth(
                "condition",
                event.target.value
              )
            }
          >
            {CONDITIONS.map(condition => (
              <option
                key={condition.value}
                value={condition.value}
              >
                {condition.label}
              </option>
            ))}
          </select>
        </div>

        <div className="odontogram-field">
          <label htmlFor="odontogram-tooth-notes">
            Clinical Notes
          </label>

          <textarea
            id="odontogram-tooth-notes"
            rows={3}
            maxLength={2000}
            value={selectedData.notes || ""}
            readOnly={!editable || saving}
            placeholder="Enter findings for this tooth..."
            onChange={event =>
              updateTooth(
                "notes",
                event.target.value
              )
            }
          />
        </div>

      </section>

      <section className="odontogram-section">
        <h4>General Clinical Notes</h4>

        <textarea
          rows={4}
          maxLength={5000}
          aria-label="General clinical notes"
          value={generalNotes}
          readOnly={!editable || saving}
          placeholder="Enter overall dental observations..."
          onChange={event =>
          {
            setGeneralNotes(event.target.value);
            setDirty(true);
            setSuccess("");
          }}
        />
      </section>

      {error && (
        <div
          className="odontogram-feedback error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="odontogram-feedback success"
          role="status"
        >
          {success}
        </div>
      )}

      <div className="odontogram-footer">

        <div className="odontogram-last-updated">
          {updatedAt
            ? `Last updated: ${
                new Date(updatedAt).toLocaleString()
              }`
            : "No saved odontogram yet."}
        </div>

        {editable && (
          <button
            type="button"
            className="odontogram-save-btn"
            disabled={saving || !dirty}
            onClick={handleSave}
          >
            {saving
              ? "Saving..."
              : "Save Odontogram"}
          </button>
        )}

      </div>

    </div>
  );
}
