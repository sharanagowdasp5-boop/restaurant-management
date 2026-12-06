import { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export function Modal({ open, onClose, title, description, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, open]);

  return <AnimatePresence>
    {open && <motion.div className="ui-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .18 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <motion.section className="ui-modal" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title" initial={{ opacity: 0, y: 10, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .985 }} transition={{ duration: .18, ease: 'easeOut' }}>
        <header className="ui-modal-head">
          <div><h2 id="ui-modal-title">{title}</h2>{description && <p>{description}</p>}</div>
          <button type="button" className="ui-icon-button" aria-label="Close dialog" title="Close dialog" onClick={onClose}><X size={18} /></button>
        </header>
        <div className="ui-modal-content">{children}</div>
        {footer && <footer className="ui-modal-footer">{footer}</footer>}
      </motion.section>
    </motion.div>}
  </AnimatePresence>;
}
