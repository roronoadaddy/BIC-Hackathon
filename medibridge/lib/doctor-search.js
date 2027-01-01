import { specialtyForDiagnosis } from "../constants/specialty-diagnoses.js";

function normalize(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function filterDoctors(doctors, query) {
  const search = normalize(query);
  if (!search) return doctors;
  const specialty = specialtyForDiagnosis(search);
  return doctors.filter((doctor) => {
    if (specialty) return normalize(doctor.specialty) === normalize(specialty);
    return [
      doctor.name ?? doctor.full_name, doctor.city, doctor.specialty,
      doctor.place, doctor.keywords, doctor.qualifications,
    ].some((value) => normalize(value).includes(search));
  });
}
