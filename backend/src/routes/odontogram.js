import { Elysia } from "elysia";
import { createClient } from "@supabase/supabase-js";

// Dedicated server-side client.
// Do not share the client used for signing users in.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  }
);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_CONDITIONS = [
  "not_assessed",
  "healthy",
  "caries",
  "missing",
  "filled",
  "for_extraction",
  "crown",
  "root_canal",
  "impacted",
  "fractured"
];

const VALID_TEETH = new Set(
  [1, 2, 3, 4].flatMap(quadrant =>
    Array.from(
      { length: 8 },
      (_, index) =>
        String(quadrant * 10 + index + 1)
    )
  )
);

// AUTHENTICATION AND AUTHORIZATION
async function authorize(
  headers,
  set,
  patientId,
  write = false
)
{
  const authorization =
    headers.authorization || "";

  const match =
    authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match)
  {
    set.status = 401;

    return {
      success: false,
      message: "Authentication required."
    };
  }

  const token = match[1];

  const {
    data: authData,
    error: authError
  } = await supabase.auth.getUser(token);

  if (authError || !authData?.user)
  {
    set.status = 401;

    return {
      success: false,
      message: "Invalid or expired session."
    };
  }

  const {
    data: user,
    error: userError
  } = await supabase
    .from("users")
    .select("id, role, is_archived")
    .eq("id", authData.user.id)
    .single();

  if (userError || !user || user.is_archived)
  {
    set.status = 403;

    return {
      success: false,
      message: "Access denied."
    };
  }

  const role = String(user.role || "")
  .trim()
  .toLowerCase();

console.log("[ODONTOGRAM] Authenticated role:", role);
console.log("[ODONTOGRAM] Can edit:", ["admin", "dentist"].includes(role));

  const allowedRoles = write
  ? ["admin", "dentist"]
  : ["admin", "staff", "dentist"];

  if (!allowedRoles.includes(role))
  {
    set.status = 403;

    return {
      success: false,
      message: "Insufficient permissions."
    };
  }

  if (!UUID_PATTERN.test(patientId))
  {
    set.status = 400;

    return {
      success: false,
      message: "Invalid registered patient ID."
    };
  }

  const {
    data: patient,
    error: patientError
  } = await supabase
    .from("users")
    .select("id, role, is_archived")
    .eq("id", patientId)
    .maybeSingle();

  if (patientError)
  {
    set.status = 500;

    return {
      success: false,
      message: "Unable to verify patient."
    };
  }

  if (
    !patient ||
    patient.is_archived ||
    String(patient.role || "")
      .trim()
      .toLowerCase() !== "patient"
  )
  {
    set.status = 404;

    return {
      success: false,
      message: "Registered patient not found."
    };
  }

  // Dentists may only access their own patients.
  if (role === "dentist")
  {
    const {
      data: appointments,
      error: appointmentError
    } = await supabase
      .from("appointments")
      .select("id")
      .eq("patient_id", patientId)
      .eq("dentist_id", user.id)
      .in("status", ["scheduled", "completed"])
      .limit(1);

    if (appointmentError)
    {
      set.status = 500;

      return {
        success: false,
        message: "Unable to verify patient access."
      };
    }

    if (!appointments?.length)
    {
      set.status = 403;

      return {
        success: false,
        message: "Patient is not assigned to you."
      };
    }
  }

  return {
    success: true,
    user,
    role
  };
}

// VALIDATE CHART DATA
function validateChart(chartData)
{
  if (
    !chartData ||
    typeof chartData !== "object" ||
    Array.isArray(chartData)
  )
  {
    return false;
  }

  return Object.entries(chartData).every(
    ([toothNumber, tooth]) =>
    {
      return (
        VALID_TEETH.has(toothNumber) &&
        tooth !== null &&
        typeof tooth === "object" &&
        !Array.isArray(tooth) &&
        VALID_CONDITIONS.includes(
          tooth.condition
        ) &&
        typeof tooth.notes === "string" &&
        tooth.notes.length <= 2000
      );
    }
  );
}

export const odontogramRoutes =
  new Elysia({
    prefix: "/odontograms"
  })

// GET PATIENT ODONTOGRAM
.get(
  "/:patientId",
  async ({ params, headers, set }) =>
  {
    const access = await authorize(
      headers,
      set,
      params.patientId
    );

    if (!access.success)
    {
      return access;
    }

    const {
      data,
      error
    } = await supabase
      .from("patient_odontograms")
      .select("*")
      .eq("patient_id", params.patientId)
      .maybeSingle();

    if (error)
    {
      console.error(
        "Odontogram retrieval failed:",
        error.code
      );

      set.status = 500;

      return {
        success: false,
        message: "Failed to retrieve odontogram."
      };
    }

    return {
    success: true,
    odontogram: data || null,
    canEdit: ["admin", "dentist"].includes(access.role)
    };
  }
)

// CREATE OR UPDATE PATIENT ODONTOGRAM
.put(
  "/:patientId",
  async ({ params, body, headers, set }) =>
  {
    const access = await authorize(
      headers,
      set,
      params.patientId,
      true
    );

    if (!access.success)
    {
      return access;
    }

    const {
      chart_data,
      general_notes = ""
    } = body || {};

    if (
      !validateChart(chart_data) ||
      typeof general_notes !== "string" ||
      general_notes.length > 5000
    )
    {
      set.status = 400;

      return {
        success: false,
        message: "Invalid odontogram data."
      };
    }

    const {
      data: existing,
      error: lookupError
    } = await supabase
      .from("patient_odontograms")
      .select("id")
      .eq("patient_id", params.patientId)
      .maybeSingle();

    if (lookupError)
    {
      set.status = 500;

      return {
        success: false,
        message: "Failed to check existing chart."
      };
    }

    const payload = {
      chart_data,
      general_notes,
      updated_by: access.user.id,
      updated_at: new Date().toISOString()
    };

    let result;

    if (existing)
    {
      // UPDATE EXISTING CHART
      result = await supabase
        .from("patient_odontograms")
        .update(payload)
        .eq("id", existing.id)
        .select()
        .single();
    }
    else
    {
      // CREATE FIRST CHART
      result = await supabase
        .from("patient_odontograms")
        .insert({
          ...payload,
          patient_id: params.patientId,
          created_by: access.user.id
        })
        .select()
        .single();
    }

    if (result.error)
    {
      console.error(
        "Odontogram save failed:",
        result.error.code
      );

      set.status =
        result.error.code === "23505"
          ? 409
          : 500;

      return {
        success: false,
        message:
          result.error.code === "23505"
            ? "A chart already exists. Reload and try again."
            : "Failed to save odontogram."
      };
    }

    return {
      success: true,
      message: "Odontogram saved successfully.",
      odontogram: result.data
    };
  }
);