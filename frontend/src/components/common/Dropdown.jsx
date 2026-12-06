import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function Dropdown({ label, children }) {
  const [open, setOpen] = useState(false);
  return <div className="ui-dropdown">
    <button className="ui-button ui-button-subtle ui-button-small" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{label}<ChevronDown size={15} /></button>
    {open && <div className="ui-dropdown-menu" onClick={() => setOpen(false)}>{children}</div>}
  </div>;
}
