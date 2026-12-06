export function Input({ label, error, id, ...props }) {
  const controlId = id || props.name;
  return <label className="ui-field" htmlFor={controlId}>
    {label && <span className="ui-field-label">{label}{props.required && <span className="ui-required" aria-hidden="true"> *</span>}</span>}
    <input id={controlId} aria-invalid={Boolean(error)} {...props} />
    {error && <small className="ui-field-error">{error}</small>}
  </label>;
}

export function Select({ label, error, id, children, ...props }) {
  const controlId = id || props.name;
  return <label className="ui-field" htmlFor={controlId}>
    {label && <span className="ui-field-label">{label}{props.required && <span className="ui-required" aria-hidden="true"> *</span>}</span>}
    <select id={controlId} aria-invalid={Boolean(error)} {...props}>{children}</select>
    {error && <small className="ui-field-error">{error}</small>}
  </label>;
}

export function Textarea({ label, error, id, ...props }) {
  const controlId = id || props.name;
  return <label className="ui-field" htmlFor={controlId}>
    {label && <span className="ui-field-label">{label}{props.required && <span className="ui-required" aria-hidden="true"> *</span>}</span>}
    <textarea id={controlId} aria-invalid={Boolean(error)} {...props} />
    {error && <small className="ui-field-error">{error}</small>}
  </label>;
}

export function Checkbox({ label, id, ...props }) {
  const controlId = id || props.name;
  return <label className="ui-check" htmlFor={controlId}><input id={controlId} type="checkbox" {...props} /><span>{label}</span></label>;
}

export function Radio({ label, id, ...props }) {
  const controlId = id || props.name;
  return <label className="ui-check" htmlFor={controlId}><input id={controlId} type="radio" {...props} /><span>{label}</span></label>;
}
