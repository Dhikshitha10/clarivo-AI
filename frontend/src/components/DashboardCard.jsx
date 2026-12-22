const DashboardCard = ({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = '',
}) => {
  return (
    <section
      className={`glass-card p-5 sm:p-6 border-clarivo-border ${className}`}
    >
      {(title || subtitle || Icon || action) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {Icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-clarivo-darkPurple/80 border border-clarivo-border text-clarivo-cyan">
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div>
              {title && (
                <h2 className="text-base font-semibold text-clarivo-text">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-0.5 text-xs text-clarivo-muted">{subtitle}</p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
};

export default DashboardCard;
