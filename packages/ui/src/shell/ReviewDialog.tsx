import type { ReactNode } from 'react';
import { Icon, type IconName } from '../foundation/Icon';
import { Switch, type SwitchProps } from '../primitives/Feedback';
import { Stack } from '../layout/Spacing';
import { useDesktop } from './Desktop';
import { Modal, type ModalProps } from './Modal';

export interface ReviewDialogProps extends Omit<
  ModalProps,
  'title' | 'size' | 'titlebarPlatform' | 'renderNative' | 'className'
> {
  title: string;
}

export function ReviewDialog({ children, ...props }: ReviewDialogProps) {
  const { windowPlatform } = useDesktop();
  return (
    <Modal draggable surface="solid" {...props} className="ds-review" titlebarPlatform={windowPlatform}>
      <Stack gap="xl">{children}</Stack>
    </Modal>
  );
}

export interface ReviewHeaderProps {
  graphic: ReactNode;
  name: ReactNode;
  identifier?: ReactNode;
  status?: ReactNode;
  description?: ReactNode;
}

export function ReviewHeader({ graphic, name, identifier, status, description }: ReviewHeaderProps) {
  return (
    <header className="ds-review-header">
      {graphic}
      <Stack gap="xs">
        <strong>{name}</strong>
        {identifier && <span>{identifier}</span>}
      </Stack>
      {status && <div className="ds-review-status">{status}</div>}
      {description && <p>{description}</p>}
    </header>
  );
}

export interface ReviewSectionProps {
  icon: IconName;
  title: string;
  children: ReactNode;
}

export function ReviewSection({ icon, title, children }: ReviewSectionProps) {
  return (
    <section className="ds-review-section" aria-label={title}>
      <h3>
        <Icon name={icon} size={18} />
        {title}
      </h3>
      {children}
    </section>
  );
}

export interface ReviewOptionsProps extends Pick<SwitchProps, 'checked' | 'onCheckedChange' | 'disabled'> {
  label: string;
  children: ReactNode;
}

export function ReviewOptions({ label, children, ...control }: ReviewOptionsProps) {
  return (
    <Stack gap="md" className="ds-review-options">
      <Switch labelFirst {...control}>
        {label}
      </Switch>
      {control.checked && children}
    </Stack>
  );
}
