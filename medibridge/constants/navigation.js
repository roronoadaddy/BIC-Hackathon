export const navigation = {
  patient: {
    roleId: "patient",
    portal: "Patient portal",
    role: "Patient",
    items: [
      { label: "Home", href: "/patient/dashboard", icon: "home" },
      { label: "Reports & prescriptions", href: "/patient/reports", aliases: ["/patient/prescriptions"], icon: "spark" },
      { label: "Doctors", href: "/patient/find-doctors", icon: "doctors" },
      { label: "Appointments", href: "/patient/appointments", icon: "calendar" },
      { label: "Recovery", href: "/patient/recovery", icon: "pulse" },
      { label: "Emergency", href: "/patient/emergency", icon: "ambulance", urgent: true },
      { label: "Health history", href: "/patient/history", icon: "clock" },
    ],
    preferences: [
      { label: "Profile", href: "/patient/profile", icon: "user" },
      { label: "Settings", href: "/patient/settings", icon: "settings" },
      { label: "Personalization", href: "/patient/personalization", icon: "spark" },
      { label: "Help & support", href: "/patient/help", icon: "help" },
    ],
    mobile: [
      { label: "Home", href: "/patient/dashboard", icon: "home" },
      { label: "Documents", href: "/patient/reports", icon: "spark" },
      { label: "Doctors", href: "/patient/find-doctors", icon: "doctors" },
      { label: "Recovery", href: "/patient/recovery", icon: "pulse" },
      { label: "Emergency", href: "/patient/emergency", icon: "ambulance", urgent: true },
    ],
    account: { href: "/patient/profile" },
  },
  doctor: {
    roleId: "doctor",
    portal: "Doctor portal",
    role: "Doctor",
    items: [
      { label: "Dashboard", href: "/doctor/dashboard", icon: "home" },
      { label: "Appointments", href: "/doctor/appointments", icon: "calendar" },
      { label: "Patients", href: "/doctor/patients", icon: "users" },
      { label: "Follow-ups", href: "/doctor/follow-ups", icon: "pulse" },
      { label: "Schedule", href: "/doctor/schedule", icon: "clock" },
      { label: "Profile", href: "/doctor/profile", icon: "user" },
    ],
    preferences: [
      { label: "Settings", href: "/doctor/settings", icon: "settings" },
      { label: "Personalization", href: "/doctor/personalization", icon: "spark" },
      { label: "Help & support", href: "/doctor/help", icon: "help" },
    ],
    mobile: [
      { label: "Dashboard", href: "/doctor/dashboard", icon: "home" },
      { label: "Appointments", href: "/doctor/appointments", icon: "calendar" },
      { label: "Patients", href: "/doctor/patients", icon: "users" },
      { label: "Profile", href: "/doctor/profile", icon: "user" },
    ],
    account: { href: "/doctor/profile" },
  },
  emergency: {
    roleId: "emergency",
    portal: "Emergency workspace",
    role: "Emergency services",
    items: [
      { label: "Dashboard", href: "/emergency/dashboard", icon: "ambulance", urgent: true },
      { label: "Requests", href: "/emergency/requests", icon: "file" },
      { label: "Tracking", href: "/emergency/tracking", icon: "pin" },
    ],
    preferences: [
      { label: "Profile", href: "/emergency/profile", icon: "user" },
      { label: "Settings", href: "/emergency/settings", icon: "settings" },
    ],
    mobile: [
      { label: "Dashboard", href: "/emergency/dashboard", icon: "ambulance", urgent: true },
      { label: "Requests", href: "/emergency/requests", icon: "file" },
      { label: "Tracking", href: "/emergency/tracking", icon: "pin" },
    ],
    account: { href: "/emergency/profile" },
  },
  admin: {
    roleId: "admin",
    portal: "Admin portal",
    role: "Admin",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: "home" },
      { label: "Insights", href: "/admin/analytics", icon: "chart" },
      { label: "Users", href: "/admin/users", icon: "users" },
      { label: "Doctors", href: "/admin/doctors", icon: "doctors" },
      { label: "Ambulances", href: "/admin/ambulances", icon: "ambulance", urgent: true },
    ],
    preferences: [
      { label: "Profile", href: "/admin/profile", icon: "user" },
      { label: "Settings", href: "/admin/settings", icon: "settings" },
      { label: "Personalization", href: "/admin/personalization", icon: "spark" },
      { label: "Help & support", href: "/admin/help", icon: "help" },
    ],
    mobile: [
      { label: "Dashboard", href: "/admin/dashboard", icon: "home" },
      { label: "Insights", href: "/admin/analytics", icon: "chart" },
      { label: "Users", href: "/admin/users", icon: "users" },
      { label: "Doctors", href: "/admin/doctors", icon: "doctors" },
      { label: "Ambulances", href: "/admin/ambulances", icon: "ambulance", urgent: true },
    ],
    account: { href: "/admin/profile" },
  },
};

export function findNavItem(section, pathname) {
  const all = [...section.items, ...section.preferences];
  const paths = (item) => [item.href, ...(item.aliases ?? [])];
  return (
    all.find((item) => paths(item).includes(pathname)) ||
    all.find((item) => paths(item).some((path) => pathname.startsWith(`${path}/`))) ||
    null
  );
}
