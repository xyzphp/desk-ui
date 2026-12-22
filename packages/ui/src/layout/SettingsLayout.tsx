import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../foundation/Icon';
import { useDesktop } from '../shell/Desktop';
import type { SegmentedControlProps } from '../shell/Pickers';
import { AppLayout } from './Nav';

interface Choice {
  id: string;
  trigger: HTMLButtonElement;
  title: string;
}
interface ChoicePage {
  active?: Choice;
  target: HTMLDivElement | null;
  open: (item: Choice) => void;
  back: () => void;
}
const Choices = createContext<ChoicePage | null>(null);
export const usePhoneChoices = () => useContext(Choices);

const RecordPage = createContext<((label: string) => void) | null>(null);
/** Enter the detail pane from a settings list. Outside mobile settings this is a no-op. */
export function useSettingsDetail(): (label: string) => void {
  return useContext(RecordPage) ?? ignoreDetail;
}
function ignoreDetail() { return; }

interface SettingsLayoutProps {
  nestedBack?: () => void;
  backDisabled?: boolean;
  initialDetail?: boolean;
  enableChoices?: boolean;
  menuTitle: string;
  title: string;
  section: string;
  launch?: object;
  className?: string;
  children: ReactNode;
}

/** Keep the form mounted while moving between the category, detail and choice pages. */
export function SettingsLayout({
  nestedBack, backDisabled, menuTitle, title, section, launch, className, children, initialDetail, enableChoices = true,
}: SettingsLayoutProps) {
  const { phone } = useDesktop();
  const [detail, setDetail] = useState(!!launch || !!initialDetail);
  const [record, setRecord] = useState<string>();
  const source = useRef<HTMLElement | null>(null);
  function openRecord(label: string) {
    source.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRecord(label);
  }
  const [active, setActive] = useState<Choice>();
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const previous = useRef<HTMLButtonElement | null>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const restore = useRef<HTMLElement | null>(null);
  const page = active ? 'choice' : record !== undefined ? 'record' : detail ? 'detail' : 'menu';
  useLayoutEffect(() => {
    if (launch) setDetail(true);
    setActive(undefined);
    setRecord(undefined);
  }, [launch, phone]);
  useLayoutEffect(() => { setActive(undefined); setRecord(undefined); }, [section]);
  useLayoutEffect(() => {
    if (!phone) return;
    const focus = restore.current ?? (page === 'menu' ? null : backButton.current);
    restore.current = null;
    focus?.focus({ preventScroll: true });
  }, [phone, page]);
  function back() {
    if (!active && backDisabled) return;
    if (!active && nestedBack) { nestedBack(); return; }
    restore.current = active?.trigger ?? (record !== undefined ? source.current : previous.current);
    if (active) setActive(undefined);
    else if (record !== undefined) setRecord(undefined);
    else setDetail(false);
  }
  return (
    <AppLayout className={className} data-settings-page={phone ? page : undefined} data-settings-records={(phone && enableChoices) || undefined}
      onClick={phone && !detail ? (event) => {
        const item = (event.target as Element).closest<HTMLButtonElement>('.ds-nav-item');
        if (!item || item.closest('.ds-nav')?.parentElement !== event.currentTarget) return;
        previous.current = item;
        setDetail(true);
      } : undefined}
      onKeyDown={phone && detail ? (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return;
        event.preventDefault();
        event.stopPropagation();
        back();
      } : undefined}>
      {phone && detail && (
        <div className="ds-settings-page-bar">
          <button ref={backButton} disabled={!active && backDisabled} type="button" onClick={back}
            aria-label={active ? record || title : record !== undefined || nestedBack ? title : menuTitle}>
            <Icon name="chevron-left" />
          </button>
          <strong>{active?.title ?? (nestedBack ? title : record || title)}</strong>
        </div>
      )}
      <RecordPage.Provider value={phone && detail && enableChoices ? openRecord : null}>
        <Choices.Provider value={phone && enableChoices ? { active, target, open: setActive, back } : null}>{children}</Choices.Provider>
      </RecordPage.Provider>
      {phone && <div className="ds-settings-choices" ref={setTarget} hidden={!active} />}
    </AppLayout>
  );
}

export function PhoneChoice<T extends string>({ page, title, options, value, onChange, disabled }:
  Pick<SegmentedControlProps<T>, 'options' | 'value' | 'onChange' | 'disabled'> & { page: ChoicePage; title: string }) {
  const id = useId();
  const selected = options.find((option) => option.value === value);
  return (
    <>
      <button type="button" className="ds-settings-choice" disabled={disabled}
        aria-label={`${title} ${selected?.label ?? ''}`} onClick={(event) => page.open({ id, trigger: event.currentTarget, title })}>
        {selected?.label ?? title}<Icon name="chevron-right" />
      </button>
      {page.target && page.active?.id === id && createPortal(
        <div role="group" aria-label={title}>
          {options.map((option) => (
            <button type="button" key={option.value} aria-pressed={option.value === value}
              disabled={disabled || option.disabled} onClick={() => {
                if (option.value !== value) onChange(option.value);
                page.back();
              }}>
              {option.icon && <Icon name={option.icon} />}
              <span>{option.label}{option.description && <small>{option.description}</small>}</span>
              {option.value === value && <Icon name="check" />}
            </button>
          ))}
        </div>, page.target)}
    </>
  );
}
