import Icon from "./icon";

export default function DoctorBadge({ approved }) {
  if (approved !== true) return null;
  const label = "Admin-approved doctor";
  return (
    <span className="inline-flex align-middle text-deep" role="img" aria-label={label} title={label}>
      <Icon name="shield" size={18} />
    </span>
  );
}
