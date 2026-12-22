const EmptyState = ({ icon: Icon, title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-clarivo-border bg-clarivo-bg/50 px-6 py-12 text-center">
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-clarivo-darkPurple/70 border border-clarivo-border text-clarivo-violet">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="mt-4 text-base font-semibold text-clarivo-text">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-clarivo-muted">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
};

export default EmptyState;
