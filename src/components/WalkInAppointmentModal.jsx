import {
  useEffect,
  useState
}
from "react";

import {
  createAppointmentApi,
  getAppointmentsApi
}
from "../api/appointments";

import {
  getDentistsApi,
  getDentistScheduleApi
}
from "../api/users";

import {
  getServicesApi
}
from "../api/services";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../styles/WalkInAppointmentModal.css";
import { useNotifications } from "../Context/NotificationContext";

function convertMinutesToTime(minutes)
{
  let hours =
    Math.floor(minutes / 60);

  const mins =
    minutes % 60;

  const period =
    hours >= 12
      ? "PM"
      : "AM";

  if(hours > 12)
  {
    hours -= 12;
  }

  if(hours === 0)
  {
    hours = 12;
  }

  return `${hours}:${String(mins).padStart(2, "0")} ${period}`;
}

function convertToMinutes(timeString)
{
  const [time, period] =
    timeString.split(" ");

  let [hours, minutes] =
    time.split(":").map(Number);

  if(period === "PM" && hours !== 12)
  {
    hours += 12;
  }

  if(period === "AM" && hours === 12)
  {
    hours = 0;
  }

  return (
    hours * 60 +
    minutes
  );
}

function convert12To24(time)
{
  if (!time) return "";

  const [clock, period] = time.split(" ");

  let [hours, minutes] =
    clock.split(":").map(Number);

  if (period === "PM" && hours !== 12)
  {
    hours += 12;
  }

  if (period === "AM" && hours === 12)
  {
    hours = 0;
  }

  return `${String(hours).padStart(2,"0")}:${String(minutes).padStart(2,"0")}:00`;
}

function convert24ToMinutes(time)
{
  if(!time)
  {
    return 0;
  }

  const [hours, minutes] =
    time.split(":").map(Number);

  return hours * 60 + minutes;
}


const generateTimeSlots = () => {
  const slots = [];

  const clinicOpen = 10 * 60;
  const clinicClose = 17 * 60;

  for (
    let minutes = clinicOpen;
    minutes < clinicClose;
    minutes += 30
  ) {
    slots.push(convertMinutesToTime(minutes));
  }

  return slots;
};

const times = generateTimeSlots();

function calculateEndTime(
  startTime,
  durationMinutes
)
{
  if(!startTime)
  {
    return "";
  }

  const [time, period] =
    startTime.split(" ");

  let [hours, minutes] =
    time.split(":").map(Number);

  if(period === "PM" && hours !== 12)
  {
    hours += 12;
  }

  if(period === "AM" && hours === 12)
  {
    hours = 0;
  }

  const totalMinutes =
    hours * 60 +
    minutes +
    durationMinutes;

  return convertMinutesToTime(
    totalMinutes
  );
}

function WalkInAppointmentModal({
  open,
  onClose
})
{
  const { refreshNotifications } = useNotifications();

  const [dentists,
  setDentists] =
  useState([]);

  const [services,
  setServices] =
  useState([]);

  const [appointments,
  setAppointments] =
  useState([]);

  const [
  dentistSchedule,
  setDentistSchedule
  ] =
  useState(null);

  const [selectedServices,
  setSelectedServices] =
  useState([]);

  const [form,
  setForm] =
  useState({
    guest_name: "",
    guest_contact: "",
    guest_email: "",

    dentist_id: "",
    branch_id: "Hagonoy",

    appointment_date: "",
    appointment_time: "",

    payment_method: "Cash",

    reason_for_visit: "",
    notes: ""
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() =>
  {
    if(!open)
      return;

    loadData();
  },
  [open]);

  useEffect(() =>
{
  async function loadSchedule()
  {
    if(!form.dentist_id)
    {
      setDentistSchedule(null);
      return;
    }

    try
    {
      const schedule =
        await getDentistScheduleApi(
          form.dentist_id
        );

        console.log(
  "LEAVES:",
  schedule.leaves
);

console.log(
  "FIRST LEAVE:",
  schedule.leaves?.[0]
);

      console.log(
        "DENTIST SCHEDULE:",
        schedule
      );

      setDentistSchedule(
        schedule
      );
    }
    catch(error)
    {
      console.error(error);

      setDentistSchedule(null);
    }
  }

  loadSchedule();

},
[
  form.dentist_id
]);

  async function loadData()
  {
    setLoadingData(true);
    setError("");

    try
    {
      const dentistsResponse =
        await getDentistsApi();

      const servicesResponse =
        await getServicesApi();

      const appointmentsResponse =
        await getAppointmentsApi();

      setDentists(
        dentistsResponse.dentists || []
      );

      setServices(
        servicesResponse.services || []
      );

      setAppointments(
        appointmentsResponse.appointments || []
      );
    }
    catch(error)
    {
      console.error(error);

      setError(
        "Failed to load appointment data. Please reopen the modal to retry."
      );
    }
    finally
    {
      setLoadingData(false);
    }
  }

    function toggleService(service)
  {
    const exists =
      selectedServices.find(
        s =>
          s.id === service.id
      );

    if(exists)
    {
      setSelectedServices(
        prev =>
          prev.filter(
            s =>
              s.id !== service.id
          )
      );
    }
    else
    {
      setSelectedServices(
        prev => [
          ...prev,
          service
        ]
      );
    }

    setForm(prev => ({
      ...prev,
      appointment_time: ""
    }));
  }

  const totalAmount =
    selectedServices.reduce(
      (sum, service) =>
        sum +
        Number(service.price || 0),
      0
    );

  const totalDuration =
    selectedServices.reduce(
      (sum, service) =>
        sum +
        Number(
          service.duration_minutes || 0
        ),
      0
    );

    const appointmentEndTime =
  calculateEndTime(
    form.appointment_time,
    totalDuration
  );

const unavailableTimes =
  times.filter((time) =>
{
  if(
    !form.appointment_date ||
    selectedServices.length === 0 ||
    !form.dentist_id
  )
  {
    return false;
  }

  const candidateStart =
    convertToMinutes(time);

  const candidateEnd =
    candidateStart +
    totalDuration;

  // Prevent booking past dates and past times today
  const now = new Date();

  const today =
    `${now.getFullYear()}-` +
    `${String(now.getMonth() + 1).padStart(2, "0")}-` +
    `${String(now.getDate()).padStart(2, "0")}`;

  const currentMinutes =
    now.getHours() * 60 +
    now.getMinutes();

  if (form.appointment_date < today) {
    return true;
  }

  if (
    form.appointment_date === today &&
    candidateStart <= currentMinutes
  ) {
    return true;
  }

const weekday =
  new Date(form.appointment_date)
    .toLocaleDateString(
      "en-US",
      {
        weekday: "long"
      }
    );

const workingDay =
  dentistSchedule?.hours?.find(
    h => h.day_name === weekday
  );

if(
  !workingDay ||
  workingDay.is_off
)
{
  return true;
}

const clinicOpen =
  convert24ToMinutes(
    workingDay.start_time
  );

const clinicClose =
  convert24ToMinutes(
    workingDay.end_time
  );

if(
  candidateStart < clinicOpen ||
  candidateEnd > clinicClose
)
{
  return true;
}

const lunch =
  dentistSchedule?.lunch;

if(lunch)
{
  const lunchStart =
    convert24ToMinutes(
      lunch.lunch_start
    );

  const lunchEnd =
    convert24ToMinutes(
      lunch.lunch_end
    );

  const appliesTo =
    lunch.applies_to;

  const isWeekend =
    weekday === "Saturday" ||
    weekday === "Sunday";

  const customDays =
  appliesTo?.startsWith?.("custom:")
    ? appliesTo
        .slice("custom:".length)
        .split(",")
        .map(day => day.trim())
    : [];

  const shouldCheckLunch =
    appliesTo === "All Days" ||
    appliesTo === "all_days" ||
    (
      (
        appliesTo === "Weekdays Only" ||
        appliesTo === "weekdays"
      ) &&
      !isWeekend
    ) ||
    customDays.includes(weekday);

  if(
    shouldCheckLunch &&
    candidateStart < lunchEnd &&
    candidateEnd > lunchStart
  )
  {
    return true;
  }
}

const approvedLeave =
  dentistSchedule?.leaves?.some(
    leave =>
      form.appointment_date >= leave.leave_from &&
      form.appointment_date <= leave.leave_to
  );

if(approvedLeave)
{
  return true;
}

if(approvedLeave)
{
  return true;
}

  return appointments.some(
    appointment =>
    {
      if(
        appointment.appointment_date !==
        form.appointment_date
      )
      {
        return false;
      }

      if(
      appointment.branch_id?.toLowerCase() !==
      form.branch_id?.toLowerCase()
    )
    {
      return false;
    }

      if(
        appointment.dentist_id !==
        form.dentist_id
      )
      {
        return false;
      }

      if(
        appointment.status !== "scheduled" &&
        appointment.status !== "pending_verification" &&
        appointment.status !== "pending_payment"
      )
      {
        return false;
      }

      const existingStart =
      convert24ToMinutes(
        appointment.appointment_time
      );

      const existingEnd =
      convert24ToMinutes(
        appointment.appointment_end_time
      );

       console.log({
  selectedDate: form.appointment_date,
  appointmentDate: appointment.appointment_date,

  selectedBranch: form.branch_id,
  appointmentBranch: appointment.branch_id,

  selectedDentist: form.dentist_id,
  appointmentDentist: appointment.dentist_id,

  selectedStatus: appointment.status,

  selectedStart: candidateStart,
  existingStart: existingStart,
  existingEnd: existingEnd
});

      return (
        candidateStart < existingEnd &&
        candidateEnd > existingStart
      );
    }
  );
});


  async function handleSubmit()
  {
    if (saving || loadingData) return;
    setError("");
    if (!selectedServices.length || !form.guest_name.trim() || !form.guest_contact.trim() || !form.dentist_id || !form.appointment_date || !form.appointment_time) {
      setError("Please complete the required fields and select at least one service.");
      return;
    }
    if (unavailableTimes.includes(form.appointment_time)) {
      setError("That time is unavailable. Please select another time.");
      return;
    }
    setSaving(true);
    try
    {
      const appointment_end_time =
  appointmentEndTime;

const payload =
{
  patient_id: null,

  guest_name:
    form.guest_name,

  guest_contact:
    form.guest_contact,

  guest_email:
    form.guest_email,

  dentist_id:
    form.dentist_id,

  branch_id:
    form.branch_id,

  appointment_date:
    form.appointment_date,

  appointment_time:
  convert12To24(
    form.appointment_time
  ),

appointment_end_time:
  convert12To24(
    appointmentEndTime
  ),

  selected_services:
    selectedServices,

  payment_method:
    form.payment_method,

  reason_for_visit:
    form.reason_for_visit,

  notes:
    form.notes,

  total_amount:
    totalAmount,

  downpayment_amount: 0,

  receipt_url: null,

  cancellation_deadline: null,

  payment_status: "pending",

  status: "scheduled"
};



await createAppointmentApi(
  payload
);

refreshNotifications();

const appointmentsResponse =
  await getAppointmentsApi();

setAppointments(
  appointmentsResponse.appointments || []
);

setForm({
  guest_name: "",
  guest_contact: "",
  guest_email: "",

  dentist_id: "",
  branch_id: "Hagonoy",

  appointment_date: "",
  appointment_time: "",

  payment_method: "Cash",

  reason_for_visit: "",
  notes: ""
});

setSelectedServices([]);

      window.dispatchEvent(
        new Event(
          "appointment-created"
        )
      );

      alert(
        "Appointment created successfully."
      );

      onClose();
    }
    catch(error)
{
  console.error("FULL ERROR:", error);

  console.log("RESPONSE:", error.response);

  console.log("DATA:", error.response?.data);

  setError(error.response?.data?.message || "Failed to create appointment.");
}
    finally { setSaving(false); }
  }


  if(!open)
    return null;

  const filteredDentists =
  dentists.filter(
    dentist =>
      dentist.branch_key ===
      form.branch_id
  );

  const selectedDentist =
  filteredDentists.find(
    d => d.id === form.dentist_id
  );

    const today = new Date();
  const todayValue = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
  const canPickTime = Boolean(form.appointment_date && form.dentist_id && selectedServices.length);
  const availableCount = times.length - unavailableTimes.length;
  function updateForm(changes) { setForm(prev => ({ ...prev, ...changes })); setError(""); }
  function closeModal() { if (!saving) onClose(); }

  return (
    <div className="walkin-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
      <div className="walkin-modal" role="dialog" aria-modal="true" aria-labelledby="walkin-title">
        <div className="walkin-header">
          <h2 id="walkin-title">Make Appointment</h2>
          <button type="button" className="walkin-close-btn" onClick={closeModal} aria-label="Close modal"><i className="bi bi-x-lg"></i></button>
        </div>

        <div className="walkin-body">
          <div className="walkin-card">
          <section className="walkin-section">
            <div className="walkin-section-heading pink">
              <i className="bi bi-person-circle"></i>
              <h3>Patient</h3>
            </div>

            <div className="walkin-section-content">
              <div className="walkin-grid walkin-grid-3">
                <div className="walkin-field">
                  <label>Full Name <span className="req">*</span></label>
                  <input placeholder="Full name" value={form.guest_name} onChange={(e) => updateForm({ guest_name: e.target.value })} />
                </div>
                <div className="walkin-field">
                  <label>Contact Number <span className="req">*</span></label>
                  <input type="tel" placeholder="09XX XXX XXXX" value={form.guest_contact} onChange={(e) => updateForm({ guest_contact: e.target.value })} />
                </div>
                <div className="walkin-field">
                  <label>Email</label>
                  <input type="email" placeholder="name@email.com" value={form.guest_email} onChange={(e) => updateForm({ guest_email: e.target.value })} />
                </div>
              </div>
            </div>
          </section>

          <section className="walkin-section">
            <div className="walkin-section-heading pink">
              <i className="bi bi-clipboard2-pulse"></i>
              <h3>Services</h3>
            </div>

            <div className="walkin-section-content">
              <div className="walkin-services">
                {loadingData && <span className="walkin-muted">Loading services...</span>}
                {!loadingData && services.length === 0 && <span className="walkin-muted">No services available.</span>}
                {services.map((service) => (
                  <label key={service.id} className="service-chip"><input type="checkbox" checked={selectedServices.some((s) => s.id === service.id)} onChange={() => toggleService(service)} />{service.name}</label>
                ))}
              </div>
            </div>
          </section>

          <section className="walkin-section">
            <div className="walkin-section-heading pink">
              <i className="bi bi-calendar2-week"></i>
              <h3>Schedule</h3>
            </div>

            <div className="walkin-section-content">
              <div className="walkin-grid">
                <div className="walkin-field">
                  <label>Branch</label>
                  <select value={form.branch_id} onChange={(e) => updateForm({ branch_id: e.target.value, dentist_id: "", appointment_time: "" })}>
                    <option value="Hagonoy">Hagonoy</option>
                    <option value="Paombong">Paombong</option>
                  </select>
                </div>
                <div className="walkin-field">
                  <label>Dentist <span className="req">*</span></label>
                  <select value={form.dentist_id} onChange={(e) => updateForm({ dentist_id: e.target.value, appointment_time: "" })}>
                    <option value="">Select dentist</option>
                    {filteredDentists.map((dentist) => <option key={dentist.id} value={dentist.id}>{`${dentist.first_name || ""} ${dentist.last_name || ""}`.trim()}</option>)}
                  </select>
                </div>
                <div className="walkin-field">
                  <label>Date <span className="req">*</span></label>
                  <input type="date" min={todayValue} value={form.appointment_date} onChange={(e) => updateForm({ appointment_date: e.target.value, appointment_time: "" })} />
                </div>
                <div className="walkin-field">
                  <label>Time <span className="req">*</span></label>
                  <select value={form.appointment_time} disabled={!canPickTime || loadingData} onChange={(e) => updateForm({ appointment_time: e.target.value })}>
                    <option value="">{canPickTime ? `Select time (${availableCount} available)` : "Pick services, dentist and date first"}</option>
                    {times.map((time) =>
                    {
                      const taken = unavailableTimes.includes(time);

                      return <option key={time} value={time} disabled={taken}>{time}{taken ? " (Unavailable)" : ""}</option>;
                    })}
                  </select>
                </div>
                <div className="walkin-field">
                  <label>Payment Method</label>
                  <select value={form.payment_method} onChange={(e) => updateForm({ payment_method: e.target.value })}>
                    <option>Cash</option>
                    <option>Visa</option>
                    <option>Mastercard</option>
                    <option>JCB</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          <section className="walkin-section">
            <div className="walkin-section-heading purple">
              <i className="bi bi-journal-text"></i>
              <h3>Additional Details</h3>
            </div>

            <div className="walkin-section-content">
              <div className="walkin-grid">
                <div className="walkin-field">
                  <label>Reason for Visit</label>
                  <textarea placeholder="e.g. Toothache on lower left" value={form.reason_for_visit} onChange={(e) => updateForm({ reason_for_visit: e.target.value })} />
                </div>
                <div className="walkin-field">
                  <label>Notes</label>
                  <textarea placeholder="Internal notes" value={form.notes} onChange={(e) => updateForm({ notes: e.target.value })} />
                </div>
              </div>
            </div>
          </section>

          <div className="walkin-summary">
            <h3><i className="bi bi-receipt"></i>Appointment Summary</h3>

            <div className="summary-row"><span>Patient</span><strong>{form.guest_name || "-"}</strong></div>
            <div className="summary-row"><span>Branch</span><strong>{form.branch_id || "-"}</strong></div>
            <div className="summary-row"><span>Dentist</span><strong>{selectedDentist ? `${selectedDentist.first_name} ${selectedDentist.last_name}` : "-"}</strong></div>
            <div className="summary-row"><span>Services</span><strong>{selectedServices.length > 0 ? selectedServices.map((s) => s.name).join(", ") : "-"}</strong></div>
            <div className="summary-row"><span>Date</span><strong>{form.appointment_date || "-"}</strong></div>
            <div className="summary-row"><span>Time</span><strong>{form.appointment_time ? `${form.appointment_time} – ${appointmentEndTime}` : "-"}</strong></div>
            <div className="summary-row"><span>Total Duration</span><strong>{totalDuration} mins</strong></div>
            <div className="summary-row"><span>Payment</span><strong>{form.payment_method}</strong></div>
            <div className="summary-row total"><span>Total Amount</span><strong>₱{totalAmount.toLocaleString()}</strong></div>
          </div>
          </div>
        </div>

        {error && <div className="walkin-error"><i className="bi bi-exclamation-triangle"></i>{error}</div>}

        <div className="walkin-actions">
          <button type="button" className="cancel-btn" onClick={closeModal}><i className="bi bi-x-circle"></i>Cancel</button>
          <button type="button" className="create-btn" onClick={handleSubmit} disabled={saving || loadingData}><i className="bi bi-calendar2-check"></i>{saving ? "Creating..." : "Create Appointment"}</button>
        </div>
      </div>
    </div>
  );
}

export default WalkInAppointmentModal;