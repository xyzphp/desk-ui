import { useState } from 'react';
import {
  Button, DocumentPane, EmptyState, Field, IconButton, Input, List, ListItem, Property, PropertySheet,
  SearchField, Select, Sidebar, SidebarAddButton, SplitLayout, Tag, Toolbar, useDesktop, useLocale,
} from '@xyzos/desk-ui';

export const people = [
  { id: 'a', name: '李明', role: '管理员', on: true },
  { id: 'b', name: '王芳', role: '编辑', on: true },
  { id: 'c', name: '赵强', role: '访客', on: false },
];

const englishPeople = [
  { id: 'a', name: 'Li Ming', role: 'Admin', on: true },
  { id: 'b', name: 'Wang Fang', role: 'Editor', on: true },
  { id: 'c', name: 'Zhao Qiang', role: 'Visitor', on: false },
];

type Person = (typeof people)[number];

function AccountForm({ person, onSave }: { person: Person; onSave: (person: Person) => void }) {
  const english = useLocale() === 'en-US';
  const [name, setName] = useState(person.name);
  const [role, setRole] = useState(person.role);
  const changed = name.trim() !== person.name || role !== person.role;
  return (
    <form className="docs-stack" onSubmit={(event) => {
      event.preventDefault();
      if (!name.trim() || !changed) return;
      setName(name.trim());
      onSave({ ...person, name: name.trim(), role });
    }}>
      <Field label={english ? 'Display name' : '显示名称'}>
        <Input required value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label={english ? 'Role' : '角色'}>
        <Select value={role} onChange={(event) => setRole(event.target.value)}>
          {(english ? englishPeople : people).map((item) => <option key={item.role}>{item.role}</option>)}
        </Select>
      </Field>
      <div>
        <Button type="submit" variant="primary" icon="check" disabled={!name.trim() || !changed}>
          {english ? 'Save' : '保存'}
        </Button>
      </div>
    </form>
  );
}

export function AccountListDemo({ standalone = false, editable = false }: { standalone?: boolean; editable?: boolean }) {
  const { phone } = useDesktop();
  const english = useLocale() === 'en-US';
  const searchLabel = english ? 'Search accounts' : '搜索账号';
  const [accounts, setAccounts] = useState(english ? englishPeople : people);
  const [detail, setDetail] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('a');
  const shown = accounts.filter((person) => person.name.toLowerCase().includes(query.trim().toLowerCase()));
  const current = shown.find((person) => person.id === selected) ?? shown[0];
  function addAccount() {
    const id = String(accounts.length + 1);
    const name = `${english ? 'New account' : '新账号'} ${id}`;
    setAccounts([...accounts, { id, name, role: english ? 'Visitor' : '访客', on: true }]);
    setQuery('');
    setSelected(id);
    setDetail(true);
  }
  function saveAccount(next: Person) {
    setAccounts(accounts.map((entry) => entry.id === next.id ? next : entry));
    setQuery('');
    setSelected(next.id);
  }
  const active = english ? 'Active' : '启用';
  const inactive = english ? 'Disabled' : '停用';
  const sidebar = (
    <Sidebar title={english ? 'Accounts' : '账号'} count={shown.length}
      actions={editable && <SidebarAddButton label={english ? 'Add account' : '新增账号'} onClick={addAccount} />}
      search={<SearchField label={searchLabel} placeholder={searchLabel} value={query} onChange={(event) => setQuery(event.target.value)} />}>
      <List>
        {shown.map((person) => (
          <ListItem key={person.id} icon="users" title={person.name} subtitle={person.role}
            selected={current?.id === person.id}
            trailing={<Tag tone={person.on ? 'success' : 'muted'}>{person.on ? active : inactive}</Tag>}
            onSelect={() => { setSelected(person.id); setDetail(true); }} />
        ))}
      </List>
      {!shown.length && <EmptyState compact>{english ? 'No matching accounts' : '没有匹配账号'}</EmptyState>}
    </Sidebar>
  );
  if (standalone) return <div style={{ height: 260, width: 'min(100%, 280px)', display: 'flex' }}>{sidebar}</div>;
  return (
    <SplitLayout sidebar={sidebar} data-phone-pane={phone ? detail ? 'detail' : 'list' : undefined}>
      <Toolbar>
        {phone && <IconButton icon="chevron-left" label={english ? 'Back to accounts' : '返回账号列表'}
          variant="quiet" onClick={() => setDetail(false)} />}
        {english ? 'Account details' : '账号详情'}
      </Toolbar>
      <DocumentPane>
        {!current && <EmptyState compact>{english ? 'No account selected' : '未选择账号'}</EmptyState>}
        {current && editable && <AccountForm key={current.id} person={current} onSave={saveAccount} />}
        {current && !editable && <PropertySheet>
          <Property label={english ? 'Name' : '姓名'}>{current.name}</Property>
          <Property label={english ? 'Role' : '角色'}>{current.role}</Property>
          <Property label={english ? 'Status' : '状态'}>{current.on ? active : inactive}</Property>
        </PropertySheet>}
      </DocumentPane>
    </SplitLayout>
  );
}
