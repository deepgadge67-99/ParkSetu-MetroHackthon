import Badge from '../ui/Badge.jsx';

const VARIANT_TO_COLOR = {
  success: 'emerald',
  warning: 'amber',
  error: 'rose',
  neutral: 'slate',
};

export default function StatusBadge({ label, variant = 'neutral' }) {
  return (
    <Badge color={VARIANT_TO_COLOR[variant] || 'slate'} dot>
      {label}
    </Badge>
  );
}
