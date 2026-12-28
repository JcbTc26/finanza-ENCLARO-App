import type { ButtonHTMLAttributes } from 'react';

export function PrimaryAction({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="submit" className="app-primary" {...props}>
      {children}
    </button>
  );
}
