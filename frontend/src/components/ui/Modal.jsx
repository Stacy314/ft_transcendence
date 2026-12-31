import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import IconButton from './IconButton.jsx';
import './ui.css';

export default function Modal({ children, isOpen, onClose, title, className = '' }) {
    const { t } = useTranslation();
    const dialogRef = useRef(null);
    const titleId = useId();
    // React owns the open state. The browser handles modal focus and blocks the page behind it.
    useEffect(() => {
        const dialog = dialogRef.current;

        if (isOpen) {
            dialog.showModal();
        } else {
            dialog.close();
        }
    }, [isOpen]);

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            aria-labelledby={titleId}
            className={`ui-modal ${className}`.trim()}
        >
            <IconButton
                icon="close"
                variant="plain"
                label={t('common.closeDialog')}
                onClick={onClose}
                className="absolute right-2 top-2"
            />
            <h2 id={titleId} className="mb-6 pr-8 text-title font-bold">
                {title}
            </h2>
            {children}
        </dialog>
    );
}