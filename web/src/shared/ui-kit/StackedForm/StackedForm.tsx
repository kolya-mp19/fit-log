import type { ComponentProps } from 'react';
import styles from './StackedForm.module.css';

export function StackedForm({
  children,
  onSubmit,
}: Pick<ComponentProps<'form'>, 'children' | 'onSubmit'>) {
  return (
    <form className={styles.form} onSubmit={onSubmit}>
      {children}
    </form>
  );
}
