export const SPECIALTY_DIAGNOSES = [
  {
    specialty: "Dermatologist",
    diagnoses: ["Psoriasis", "Impetigo", "Fungal infection", "Chicken pox", "Drug reaction", "Allergy"],
  },
  {
    specialty: "General physician",
    diagnoses: ["Common cold", "Dengue", "Malaria", "Typhoid", "Diabetes"],
  },
  {
    specialty: "Pulmonologist",
    diagnoses: ["Bronchial asthma", "Pneumonia"],
  },
  {
    specialty: "Gastroenterologist",
    diagnoses: ["Gastroesophageal reflux disease", "Peptic ulcer disease", "Jaundice"],
  },
  {
    specialty: "Orthopedist",
    diagnoses: ["Arthritis", "Cervical spondylosis"],
  },
  {
    specialty: "Cardiologist",
    diagnoses: ["Hypertension", "Varicose veins"],
  },
  {
    specialty: "Neurologist",
    diagnoses: ["Migraine"],
  },
  {
    specialty: "Urologist",
    diagnoses: ["Urinary tract infection"],
  },
];

export function specialtyForDiagnosis(value) {
  const query = String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!query) return null;

  return SPECIALTY_DIAGNOSES.find(({ diagnoses }) =>
    diagnoses.some((diagnosis) => diagnosis.toLowerCase() === query),
  )?.specialty ?? null;
}
