import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface LoadingButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
}

export function LoadingButton({
  isLoading = false,
  loadingLabel = 'Working...',
  children,
  disabled,
  className,
  ...props
}: LoadingButtonProps) {
  return (
    <button className={className} disabled={disabled || isLoading} {...props}>
      {isLoading && <span className="button-spinner" aria-hidden="true" />}
      <span>{isLoading ? loadingLabel : children}</span>
    </button>
  );
}
