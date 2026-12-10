import axios from "axios";
import { supabase } from "../lib/supabase";

const API_URL =
  import.meta.env.VITE_API_URL;

// GET AUTHENTICATION HEADERS
async function getAuthHeaders()
{
  const {
    data: { session },
    error
  } = await supabase.auth.getSession();

  if (error || !session?.access_token)
  {
    throw new Error(
      "Your session has expired. Please log in again."
    );
  }

  return {
    Authorization:
      `Bearer ${session.access_token}`,

    "Content-Type":
      "application/json"
  };
}

// GET PATIENT ODONTOGRAM
export async function getOdontogramApi(
  patientId
)
{
  const headers =
    await getAuthHeaders();

  const response =
    await axios.get(
      `${API_URL}/odontograms/${patientId}`,
      {
        headers
      }
    );

  return response.data;
}

// SAVE PATIENT ODONTOGRAM
export async function saveOdontogramApi(
  patientId,
  chartData,
  generalNotes = ""
)
{
  const headers =
    await getAuthHeaders();

  const response =
    await axios.put(
      `${API_URL}/odontograms/${patientId}`,
      {
        chart_data: chartData,
        general_notes: generalNotes
      },
      {
        headers
      }
    );

  return response.data;
}