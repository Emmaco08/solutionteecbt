"use client";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "@phosphor-icons/react";

export function PartnerDialog({
  open,
  onClose,
  title,
  description,
  children,
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  children: React.ReactNode;
  busy?: boolean;
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-navy-deep/65 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="hub hub-dialog">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-xl font-bold tracking-tight">{title}</Dialog.Title>
              <Dialog.Description className="mt-1.5 text-sm text-muted-foreground">{description}</Dialog.Description>
            </div>
            <Dialog.Close
              disabled={busy}
              aria-label="Close"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-muted hover:bg-border"
            >
              <X size={19} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
