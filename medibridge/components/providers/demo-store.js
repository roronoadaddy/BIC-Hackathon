"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  DEMO_APPOINTMENTS,
  DEMO_CHECKS,
  DEMO_DOCTOR_NAME,
  DEMO_PATIENT,
  DEMO_PATIENT_CITY,
  DEMO_WEEKDAYS,
} from "../../constants/demo-data";
import { formatDay } from "../../lib/utils";

const DemoContext = createContext(null);

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo must be used inside DemoProvider");
  return value;
}

export default function DemoProvider({ today, children }) {
  const [patient, setPatient] = useState(DEMO_PATIENT);
  const [patientCity, setPatientCity] = useState(DEMO_PATIENT_CITY);
  const [doctorName, setDoctorName] = useState(DEMO_DOCTOR_NAME);
  const [appointments, setAppointments] = useState(DEMO_APPOINTMENTS);
  const [checks, setChecks] = useState(DEMO_CHECKS);
  const [available, setAvailable] = useState(true);
  const [schedule, setSchedule] = useState(() =>
    DEMO_WEEKDAYS.filter((day) =>
      [
        "Monday",
        "Wednesday",
        "Friday",
        formatDay(today, 2, { weekday: "long" }),
        formatDay(today, 4, { weekday: "long" }),
      ].includes(day),
    ),
  );
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [online, setOnline] = useState(true);
  const [simulateOffline, setSimulateOffline] = useState(false);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 3800);
    return () => window.clearTimeout(id);
  }, [notice]);

  const onlineNow = online && !simulateOffline;

  const value = useMemo(
    () => ({
      patient,
      setPatient,
      patientCity,
      setPatientCity,
      doctorName,
      setDoctorName,
      appointments,
      setAppointments,
      checks,
      setChecks,
      available,
      setAvailable,
      schedule,
      setSchedule,
      notice,
      setNotice,
      error,
      setError,
      onlineNow,
      online,
      simulateOffline,
      setSimulateOffline,
      dayLabel: (offset, options) => formatDay(today, offset, options),
      weekdayOf: (offset) => formatDay(today, offset, { weekday: "long" }),
      // Demo actions never touch a server; going offline only blocks the simulation.
      requireOnline() {
        if (onlineNow) return true;
        setError("You’re offline. Reconnect to try this demo action again.");
        return false;
      },
      updateAppointment(id, status) {
        if (!onlineNow) {
          setError("You’re offline. Reconnect to try this demo action again.");
          return false;
        }
        setAppointments((items) =>
          items.map((item) => (item.id === id ? { ...item, status } : item)),
        );
        setNotice(`Appointment ${status.toLowerCase()}.`);
        return true;
      },
      addAppointment(appointment) {
        setAppointments((items) => [...items, appointment]);
      },
      goOfflineToggle() {
        setSimulateOffline((was) => !was);
        setError("");
      },
    }),
    [
      today,
      patient,
      patientCity,
      doctorName,
      appointments,
      checks,
      available,
      schedule,
      notice,
      error,
      onlineNow,
      online,
      simulateOffline,
    ],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}
