import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import * as stylex from "@stylexjs/stylex";
import { useEffect, type ReactNode } from "react";
import { holdBack } from "../route";

interface Props {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A dialog over a live call. */
export function CallDialog({ title, isOpen, onClose, children }: Props) {
  // Back closes this instead of hanging up.
  useEffect(() => (isOpen ? holdBack(onClose) : undefined), [isOpen, onClose]);

  return (
    <Dialog isOpen={isOpen} onOpenChange={onClose} width={350} maxHeight="calc(100dvh - 32px)" xstyle={styles.dialog}>
      <DialogHeader title={<span {...stylex.props(styles.title)}>{title}</span>} onOpenChange={onClose} />
      <div {...stylex.props(styles.content)}>{children}</div>
    </Dialog>
  );
}

const styles = stylex.create({
  // In the dark theme a dialog is a step lighter than the page, and so are the fields on it.
  dialog: {
    "--color-background-muted": "light-dark(#f1f2f5, #29313c)",
    "--color-border": "light-dark(#e3e5e9, #343d4a)",
    backgroundColor: "light-dark(#ffffff, #1a2029)",
    borderRadius: 14,
  },
  title: {
    fontSize: 17,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
});
