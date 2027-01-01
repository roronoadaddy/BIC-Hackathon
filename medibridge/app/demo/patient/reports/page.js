import { redirect } from "next/navigation";

export const metadata = { title: "Reports & prescriptions demo" };

export default function PatientDocumentsDemoPage() {
  redirect("/demo/patient");
}
