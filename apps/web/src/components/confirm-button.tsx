"use client";

import type { ComponentProps } from "react";
import { buttonClass } from "./ui";

/** A submit button that asks first, for actions that are hard to undo. */
export function ConfirmButton({
  message,
  variant = "danger",
  size = "sm",
  className,
  ...props
}: ComponentProps<"button"> & {
  message: string;
  variant?: Parameters<typeof buttonClass>[0];
  size?: Parameters<typeof buttonClass>[1];
}) {
  return (
    <button
      type="submit"
      className={buttonClass(variant, size, className)}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      {...props}
    />
  );
}
