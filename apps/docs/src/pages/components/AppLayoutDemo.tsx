import { useState } from 'react';
import {
  AppLayout, AppMain, DocumentPane, NavItem, NavSidebar, SegmentedControl, Title, useDesktop, useLocale,
} from '@xyzos/desk-ui';

export function AppLayoutDemo() {
  const { phone } = useDesktop();
  const english = useLocale() === 'en-US';
  const [page, setPage] = useState('overview');
  const title = english ? 'Navigation' : '应用导航';
  const pages = [
    { value: 'overview', label: english ? 'Overview' : '概览', icon: 'info' },
    { value: 'files', label: english ? 'Files' : '文件', icon: 'folder' },
  ] as const;
  return (
    <AppLayout>
      {!phone && <NavSidebar title={title} aria-label={title}>
        {pages.map(({ value, label, icon }) => (
          <NavItem key={value} icon={icon} current={value === page} onClick={() => setPage(value)}>{label}</NavItem>
        ))}
      </NavSidebar>}
      <AppMain>
        {phone && <SegmentedControl variant="panes" aria-label={title} value={page} options={[...pages]} onChange={setPage} />}
        <DocumentPane><Title>{pages.find((entry) => entry.value === page)?.label}</Title></DocumentPane>
      </AppMain>
    </AppLayout>
  );
}
