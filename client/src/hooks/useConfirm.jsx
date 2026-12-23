import { useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export function useConfirm() {
  const [request, setRequest] = useState(null);

  const ask = (options, onConfirm) => setRequest({ ...options, onConfirm });
  const close = () => setRequest(null);

  const dialog = request && (
    <ConfirmDialog
      title={request.title}
      text={request.text}
      confirmLabel={request.confirmLabel ?? 'Confirm'}
      danger={request.danger}
      onCancel={close}
      onConfirm={() => {
        const action = request.onConfirm;
        close();
        action();
      }}
    />
  );

  return [dialog, ask];
}