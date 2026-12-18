const VARIANT_CLASSES = {
  default: 'bg-white border border-slate-200/90 shadow-xs',
  elevated: 'bg-white border border-slate-200/80 shadow-md shadow-slate-900/5',
  muted: 'bg-slate-50 border border-slate-200/80',
  dark: 'bg-slate-900 border border-slate-800 text-white shadow-lg shadow-slate-950/20',
};

const PADDING_CLASSES = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export default function Card({
  children,
  variant = 'default',
  padding = 'md',
  hoverable = false,
  className = '',
  as: Component = 'div',
  ...props
}) {
  const hoverClasses = hoverable
    ? 'transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-950/5'
    : '';

  const composedClassName = [
    'rounded-2xl',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.default,
    PADDING_CLASSES[padding] ?? PADDING_CLASSES.md,
    hoverClasses,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={composedClassName} {...props}>
      {children}
    </Component>
  );
}
