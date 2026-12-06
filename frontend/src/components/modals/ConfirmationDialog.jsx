import { Modal } from './Modal';
import { Button } from '../common/Button';

export function ConfirmationDialog({ open, title, description, confirmLabel = 'Confirm', onCancel, onConfirm, busy = false }) {
  return <Modal open={open} onClose={onCancel} title={title} description={description}
    footer={<><Button type="button" variant="subtle" onClick={onCancel}>Cancel</Button><Button type="button" variant="danger" loading={busy} onClick={onConfirm}>{confirmLabel}</Button></>}>
    <p className="ui-confirm-copy">This action updates the current demo data only.</p>
  </Modal>;
}
