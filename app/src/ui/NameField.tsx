import type { Ref } from "react";
import { clampName } from "../../../shared/protocol";
import { Field } from "./Field";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  onBlur?: () => void;
  placeholder?: string;
  /** The edge to edge version on the blue half of a call. */
  inCall?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** "Your name", as it shows in calls. */
export function NameField({ onChange, ...props }: Props) {
  return (
    <Field
      {...props}
      label="Your name"
      onChange={(value) => onChange(clampName(value))}
      autoComplete="off"
      enterKeyHint="done"
    />
  );
}
