"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usePortal } from "../../../components/providers/portal-store";
import { Badge, Button, Tile, card, field } from "../../../components/ui/primitives";
import { dayOffset, formatDay, todayParts } from "../../../lib/utils";

const RANGES = [
  { days: 30, label: "Last 30 days", bucketSize: 1 },
  { days: 90, label: "Last 90 days", bucketSize: 7 },
  { days: 365, label: "Last 12 months", bucketSize: 31 },
];

const STATUS_SERIES = [
  { key: "Confirmed", color: "#17836f" },
  { key: "Pending", color: "#2786a5" },
  { key: "Declined", color: "#c05b79" },
  { key: "Cancelled", color: "#7b7280" },
  { key: "Other", color: "#d19b3d" },
];

const ROLE_SERIES = [
  { key: "patient", label: "Patients", color: "#56cbf9" },
  { key: "doctor", label: "Doctors", color: "#81cbb7" },
  { key: "admin", label: "Admins", color: "#9d9bd2" },
  { key: "emergency", label: "Emergency staff", color: "#ff729f" },
];

function uniqueProfiles(profiles) {
  const byId = new Map();

  for (const profile of profiles) {
    const current = byId.get(profile.id);
    if (!current || (!current.created_at && profile.created_at)) {
      byId.set(profile.id, profile);
    }
  }

  return [...byId.values()];
}

function getOffset(value, today) {
  if (!value) return null;
  const offset = dayOffset(today, value);
  return Number.isFinite(offset) ? offset : null;
}

function buildReport(profiles, doctors, appointments, today, range) {
  const startOffset = -(range.days - 1);
  const bucketCount = Math.ceil(range.days / range.bucketSize);
  const trends = Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = startOffset + index * range.bucketSize;
    const labelOffset = Math.min(
      0,
      bucketStart + Math.floor((range.bucketSize - 1) / 2),
    );

    return {
      label: formatDay(today, labelOffset, { month: "short", day: "numeric" }),
      users: 0,
      ...Object.fromEntries(STATUS_SERIES.map(({ key }) => [key, 0])),
    };
  });

  function bucketFor(value) {
    const offset = getOffset(value, today);
    if (offset === null || offset < startOffset || offset > 0) return null;

    return Math.floor((offset - startOffset) / range.bucketSize);
  }

  for (const profile of profiles) {
    if (!profile.created_at) continue;
    const bucket = bucketFor(profile.created_at);
    if (bucket !== null) trends[bucket].users += 1;
  }

  const statusCounts = Object.fromEntries(STATUS_SERIES.map(({ key }) => [key, 0]));
  for (const appointment of appointments) {
    const bucket = bucketFor(appointment.starts_at);
    if (bucket === null) continue;

    const status = STATUS_SERIES.some(({ key }) => key === appointment.status)
      ? appointment.status
      : "Other";
    trends[bucket][status] += 1;
    statusCounts[status] += 1;
  }

  const roleCounts = ROLE_SERIES.map(({ key, label, color }) => ({
    name: label,
    value: profiles.filter((profile) => profile.role === key).length,
    color,
  })).filter((role) => role.value > 0);

  const specialties = new Map();
  for (const doctor of doctors) {
    const specialty = doctor.specialty?.trim() || "Not provided";
    specialties.set(specialty, (specialties.get(specialty) ?? 0) + 1);
  }

  const rankedSpecialties = [...specialties.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
  const topSpecialties = rankedSpecialties.slice(0, 5);
  if (rankedSpecialties.length > 5) {
    topSpecialties.push({
      name: "Other specialties",
      value: rankedSpecialties.slice(5).reduce((total, item) => total + item.value, 0),
    });
  }

  return {
    trends,
    statusCounts,
    roleCounts,
    topSpecialties,
    newUsers: trends.reduce((total, item) => total + item.users, 0),
    appointmentsInRange: Object.values(statusCounts).reduce(
      (total, value) => total + value,
      0,
    ),
    approvedDoctors: doctors.filter((doctor) => doctor.approved).length,
    awaitingApproval: doctors.filter((doctor) => !doctor.approved).length,
  };
}

function csvCell(value) {
  const text = String(value ?? "");
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

function createCsv(report, range) {
  const rows = [
    ["Section", "Category", "Period", "Count"],
    ["Summary", "New accounts", range.label, report.newUsers],
    ["Summary", "Appointments", range.label, report.appointmentsInRange],
    ["Summary", "Approved doctors", "Current", report.approvedDoctors],
    ["Summary", "Awaiting approval", "Current", report.awaitingApproval],
    ...report.trends.flatMap((item) => [
      ["Activity", "New accounts", item.label, item.users],
      [
        "Activity",
        "Appointments",
        item.label,
        STATUS_SERIES.reduce((total, { key }) => total + item[key], 0),
      ],
    ]),
    ...report.roleCounts.map((item) => ["User roles", item.name, "Current", item.value]),
    ...STATUS_SERIES.map(({ key }) => [
      "Appointment status",
      key,
      range.label,
      report.statusCounts[key],
    ]),
    ...report.topSpecialties.map((item) => [
      "Doctor specialties",
      item.name,
      "Current",
      item.value,
    ]),
  ];

  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

function downloadBlob(contents, type, filename) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadPdf(report, range) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const left = 16;
  const right = pageWidth - left;
  let y = 18;

  function ensureSpace(height) {
    if (y + height > pageHeight - 15) {
      pdf.addPage();
      y = 18;
    }
  }

  function sectionTitle(title) {
    ensureSpace(14);
    pdf.setTextColor(20, 35, 59);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(title, left, y);
    y += 8;
  }

  function drawBar(label, value, max, color = [86, 203, 249]) {
    ensureSpace(9);
    const labelWidth = 42;
    const barWidth = 96;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(76, 91, 112);
    pdf.text(String(label).slice(0, 27), left, y);
    pdf.setFillColor(234, 239, 243);
    pdf.roundedRect(left + labelWidth, y - 3.5, barWidth, 4, 2, 2, "F");
    if (value > 0) {
      pdf.setFillColor(...color);
      pdf.roundedRect(
        left + labelWidth,
        y - 3.5,
        Math.max(1, (value / Math.max(1, max)) * barWidth),
        4,
        2,
        2,
        "F",
      );
    }
    pdf.setTextColor(20, 35, 59);
    pdf.text(String(value), right, y, { align: "right" });
    y += 8;
  }

  pdf.setFillColor(20, 35, 59);
  pdf.rect(0, 0, pageWidth, 39, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(20);
  pdf.text("MediBridge | Platform insights", left, 18);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(`${range.label} - Aggregated operational report`, left, 28);
  pdf.setTextColor(20, 35, 59);
  y = 51;

  sectionTitle("At a glance");
  const metrics = [
    ["New accounts", report.newUsers],
    ["Appointments", report.appointmentsInRange],
    ["Approved doctors", report.approvedDoctors],
    ["Awaiting approval", report.awaitingApproval],
  ];
  const gap = 4;
  const tileWidth = (right - left - gap * 3) / 4;
  for (const [index, [label, value]] of metrics.entries()) {
    const x = left + index * (tileWidth + gap);
    pdf.setFillColor(242, 248, 250);
    pdf.roundedRect(x, y, tileWidth, 20, 2, 2, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    pdf.setTextColor(20, 35, 59);
    pdf.text(String(value), x + 3, y + 8);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(76, 91, 112);
    pdf.text(label, x + 3, y + 15);
  }
  y += 29;

  sectionTitle("New accounts by date");
  const maxUsers = Math.max(1, ...report.trends.map((item) => item.users));
  for (const item of report.trends) {
    drawBar(item.label, item.users, maxUsers);
  }

  sectionTitle("Appointments by scheduled date");
  const appointmentTotals = report.trends.map((item) =>
    STATUS_SERIES.reduce((total, { key }) => total + item[key], 0),
  );
  const maxAppointments = Math.max(1, ...appointmentTotals);
  for (const [index, item] of report.trends.entries()) {
    drawBar(item.label, appointmentTotals[index], maxAppointments, [223, 114, 149]);
  }

  sectionTitle("Appointments by status");
  for (const { key, color } of STATUS_SERIES) {
    const rgb = color.match(/[a-f\d]{2}/gi).map((part) => Number.parseInt(part, 16));
    drawBar(key, report.statusCounts[key], Math.max(1, ...Object.values(report.statusCounts)), rgb);
  }

  sectionTitle("User roles");
  for (const role of report.roleCounts) {
    const series = ROLE_SERIES.find((item) => item.label === role.name);
    const color = series.color.match(/[a-f\d]{2}/gi).map((part) => Number.parseInt(part, 16));
    drawBar(role.name, role.value, Math.max(1, ...report.roleCounts.map((item) => item.value)), color);
  }

  sectionTitle("Provider specialties");
  for (const specialty of report.topSpecialties) {
    drawBar(
      specialty.name,
      specialty.value,
      Math.max(1, ...report.topSpecialties.map((item) => item.value)),
      [129, 203, 183],
    );
  }

  ensureSpace(12);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(100, 110, 125);
  pdf.text(
    "This report contains aggregated counts only; no patient names or clinical notes are included.",
    left,
    y + 2,
  );
  pdf.save(`medibridge-insights-${range.days}d.pdf`);
}

function MetricCard({ label, value, detail, icon }) {
  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold text-muted">{label}</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">{value}</p>
        </div>
        <Tile icon={icon} />
      </div>
      <p className="mt-3 text-sm text-muted">{detail}</p>
    </section>
  );
}

function ChartPanel({ title, description, children }) {
  return (
    <section className={`${card} min-w-0 p-4 sm:p-5`}>
      <div className="mb-4">
        <h2 className="font-extrabold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

function NoChartData({ children }) {
  return (
    <div className="grid h-full min-h-56 place-items-center rounded-xl border border-dashed border-line px-5 text-center text-sm text-muted">
      {children}
    </div>
  );
}

export default function AnalyticsView() {
  const { profiles, doctors, appointments, today } = usePortal();
  const [days, setDays] = useState(90);
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState("");
  const range = RANGES.find((item) => item.days === days) ?? RANGES[1];
  const reportToday = Array.isArray(today) ? today : todayParts();
  const report = useMemo(
    () =>
      buildReport(
        uniqueProfiles(profiles),
        doctors,
        appointments,
        reportToday,
        range,
      ),
    [profiles, doctors, appointments, reportToday, range],
  );
  const totalRoles = report.roleCounts.reduce((total, item) => total + item.value, 0);
  const maxSpecialty = Math.max(1, ...report.topSpecialties.map((item) => item.value));
  const hasTrend = report.trends.some(
    (item) =>
      item.users > 0 ||
      STATUS_SERIES.some(({ key }) => item[key] > 0),
  );

  async function exportPdf() {
    setExportError("");
    setExporting("pdf");
    try {
      await downloadPdf(report, range);
    } catch (error) {
      console.error("Could not export the admin insights PDF.", error);
      setExportError("The PDF could not be created. Please try again.");
    } finally {
      setExporting("");
    }
  }

  function exportCsv() {
    setExportError("");
    try {
      const csv = `\uFEFF${createCsv(report, range)}`;
      downloadBlob(csv, "text/csv;charset=utf-8", `medibridge-insights-${range.days}d.csv`);
    } catch (error) {
      console.error("Could not export the admin insights CSV.", error);
      setExportError("The CSV could not be created. Please try again.");
    }
  }

  return (
    <div className="grid gap-5">
      <section className={`${card} flex flex-col justify-between gap-4 bg-ink p-5 text-white sm:flex-row sm:items-center sm:p-6`}>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold">Your platform, at a glance</h2>
            <Badge tone="mint">Aggregated data</Badge>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-white/75">
            Explore account growth and care activity. Exports contain totals and categories, never patient details.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="insights-range">Reporting period</label>
          <select
            className={`${field} min-h-11 w-auto min-w-36 bg-white text-ink`}
            id="insights-range"
            onChange={(event) => setDays(Number(event.target.value))}
            value={days}
          >
            {RANGES.map((item) => (
              <option key={item.days} value={item.days}>{item.label}</option>
            ))}
          </select>
          <Button className="min-h-11" disabled={Boolean(exporting)} kind="outline" onClick={exportCsv}>
            Download CSV
          </Button>
          <Button className="min-h-11" disabled={Boolean(exporting)} kind="primary" onClick={exportPdf}>
            {exporting === "pdf" ? "Preparing PDF…" : "Download PDF"}
          </Button>
        </div>
      </section>

      {exportError && <p className="rounded-xl border border-danger bg-rose-soft p-3 font-semibold text-danger" role="alert">{exportError}</p>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          detail={`New accounts in ${range.label.toLowerCase()}`}
          icon="users"
          label="New accounts"
          value={report.newUsers}
        />
        <MetricCard
          detail={`Scheduled visits in ${range.label.toLowerCase()}`}
          icon="calendar"
          label="Appointments"
          value={report.appointmentsInRange}
        />
        <MetricCard
          detail="Currently approved and listed"
          icon="doctors"
          label="Approved doctors"
          value={report.approvedDoctors}
        />
        <MetricCard
          detail="Providers still in the review queue"
          icon="clock"
          label="Awaiting approval"
          value={report.awaitingApproval}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel
          description={`New accounts and appointment dates · ${range.label}`}
          title="Growth & care activity"
        >
          <div aria-label="Area chart of new accounts and appointments" className="h-72" role="img">
            {hasTrend ? (
              <ResponsiveContainer height="100%" width="100%">
                <AreaChart data={report.trends} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="accountFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#56cbf9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#56cbf9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--color-line)" strokeDasharray="4 5" vertical={false} />
                  <XAxis axisLine={false} dataKey="label" minTickGap={24} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                  <Tooltip
                    contentStyle={{ background: "var(--color-surface)", borderColor: "var(--color-line)", color: "var(--color-ink)", borderRadius: 12 }}
                    labelStyle={{ color: "var(--color-ink)" }}
                    itemStyle={{ color: "var(--color-ink)" }}
                  />
                  <Legend formatter={(value) => <span className="text-ink">{value}</span>} />
                  <Area dataKey="users" name="New accounts" stroke="#16728d" strokeWidth={2.5} fill="url(#accountFill)" type="monotone" />
                  <Area
                    dataKey={(item) => STATUS_SERIES.reduce((sum, { key }) => sum + item[key], 0)}
                    name="Appointments"
                    stroke="#df7295"
                    strokeWidth={2}
                    fill="transparent"
                    type="monotone"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <NoChartData>No activity in this reporting period yet.</NoChartData>
            )}
          </div>
        </ChartPanel>

        <ChartPanel
          description={`Appointment outcomes · ${range.label}`}
          title="Appointment status"
        >
          <div aria-label="Stacked bar chart of appointment status" className="h-72" role="img">
            {report.appointmentsInRange > 0 ? (
              <ResponsiveContainer height="100%" width="100%">
                <BarChart data={report.trends} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="var(--color-line)" strokeDasharray="4 5" vertical={false} />
                  <XAxis axisLine={false} dataKey="label" minTickGap={24} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                  <Tooltip
                    contentStyle={{ background: "var(--color-surface)", borderColor: "var(--color-line)", color: "var(--color-ink)", borderRadius: 12 }}
                    labelStyle={{ color: "var(--color-ink)" }}
                    itemStyle={{ color: "var(--color-ink)" }}
                  />
                  <Legend formatter={(value) => <span className="text-ink">{value}</span>} />
                  {STATUS_SERIES.map((series) => (
                    <Bar
                      dataKey={series.key}
                      fill={series.color}
                      key={series.key}
                      name={series.key}
                      stackId="appointments"
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <NoChartData>No appointments in this reporting period.</NoChartData>
            )}
          </div>
        </ChartPanel>

        <ChartPanel
          description={`Current user accounts · ${totalRoles.toLocaleString()} total`}
          title="Who makes up the platform"
        >
          <div aria-label="Donut chart of user account roles" className="h-72" role="img">
            {totalRoles > 0 ? (
              <ResponsiveContainer height="100%" width="100%">
                <PieChart>
                  <Pie
                    cx="50%"
                    cy="48%"
                    data={report.roleCounts}
                    dataKey="value"
                    innerRadius={62}
                    nameKey="name"
                    outerRadius={98}
                    paddingAngle={3}
                  >
                    {report.roleCounts.map((entry) => (
                      <Cell fill={entry.color} key={entry.name} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "var(--color-surface)", borderColor: "var(--color-line)", color: "var(--color-ink)", borderRadius: 12 }}
                    labelStyle={{ color: "var(--color-ink)" }}
                    itemStyle={{ color: "var(--color-ink)" }}
                  />
                  <Legend formatter={(value) => <span className="text-ink">{value}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <NoChartData>No user accounts are available.</NoChartData>
            )}
          </div>
        </ChartPanel>

        <ChartPanel
          description="Providers by listed specialty, including those awaiting approval"
          title="Provider coverage"
        >
          {report.topSpecialties.length > 0 ? (
            <div className="grid h-72 gap-3 overflow-y-auto pr-1">
              {report.topSpecialties.map((item) => (
                <div className="grid content-center gap-1.5" key={item.name}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{item.name}</span>
                    <span className="font-extrabold tabular-nums">{item.value}</span>
                  </div>
                  <div
                    aria-label={`${item.name}: ${item.value} doctors`}
                    className="h-3 overflow-hidden rounded-full bg-paper"
                    role="img"
                  >
                    <div
                      className="h-full rounded-full bg-[#81cbb7]"
                      style={{ width: `${(item.value / maxSpecialty) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <NoChartData>No provider specialties are available yet.</NoChartData>
          )}
        </ChartPanel>
      </div>
      <p className="text-sm text-muted">
        Appointment activity is grouped by scheduled date. Account growth uses profile creation dates in Nepal time.
      </p>
    </div>
  );
}
