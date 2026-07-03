interface FormMessageProps {
  message: string;
  tone?: 'success' | 'warning' | 'danger';
  floating?: boolean;
}

export function FormMessage({ message, tone = 'warning', floating = false }: FormMessageProps) {
  if (!message) return null;
  const classNames = ['form-message', `${tone}-message`];
  if (floating) classNames.push('action-toast');

  return (
    <p className={classNames.join(' ')} role={tone === 'danger' ? 'alert' : 'status'} aria-live="polite">
      {message}
    </p>
  );
}
