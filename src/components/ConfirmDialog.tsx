import { type FC, useEffect, useId, useRef } from 'react';
import button from './Button.module.css';
import styles from './ConfirmDialog.module.css';

const CONFIRM = 'confirm';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  // Called once per opening: true for the confirm button, false for cancel, Esc or the back gesture.
  onClose: (confirmed: boolean) => void;
};

export const ConfirmDialog: FC<ConfirmDialogProps> = ({ open, title, message, cancelLabel, confirmLabel, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      // Start on the safe choice
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Esc sets no return value and some browsers keep the previous one, so reset it every time.
    const confirmed = dialog.returnValue === CONFIRM;
    dialog.returnValue = '';
    onClose(confirmed);
  };

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={titleId} onClose={handleClose}>
      <h1 id={titleId} className={styles.title}>
        {title}
      </h1>
      <p className={styles.message}>{message}</p>
      <form method='dialog' className={styles.actions}>
        <button ref={cancelRef} type='submit' className={button.button} value='cancel'>
          {cancelLabel}
        </button>
        <button type='submit' className={`${button.button} ${button.primary}`} value={CONFIRM}>
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
};
