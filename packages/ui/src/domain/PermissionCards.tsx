import { useId, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import { useLabels, useLocale } from '../foundation/ConfigProvider';
import type { SortState } from '../layout/Data';
import { SearchField } from '../layout/Layout';
import { cx } from '../foundation/cx';
import { Icon } from '../foundation/Icon';
import { Checkbox, HelpTip, Switch } from '../primitives/Feedback';
import { Button, IconButton } from '../primitives/Button';
import { Input } from '../primitives/Field';
import type { PermissionTreeNode as Node, PermissionTreeProps } from './PermissionTree';

type Props = Pick<PermissionTreeProps, 'nodes' | 'cardTools' | 'labels' | 'readOnly' | 'onValueChange' | 'aria-label'> &
  Omit<ComponentProps<'div'>, 'children'> & {
    mode: 'permissions' | 'leaves';
    layout: 'cards' | 'menu';
    defaultSectionsCollapsed?: boolean;
    direct: Set<string>;
    effective: Set<string>;
    inherited: Set<string>;
    open: Set<string>;
    setOpen: (value: string[]) => void;
    leafAttribute?: string;
  };
interface Branch {
  node: Node;
  path: string;
  children: Branch[];
  parents: Node[];
  self: boolean;
  editable: boolean;
  items: Branch[];
  matches: Branch[];
}

interface MenuBranchProps {
  label: string;
  labels: PermissionTreeProps['labels'];
  node?: Node;
  checkbox: ReactNode;
  count: string;
  expanded: boolean;
  onToggle: () => void;
  help?: ReactNode;
  tools?: ReactNode;
  filtered?: boolean;
  children: ReactNode;
}

function preventSearchSubmit(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
}

/** 展开控件和授权复选框各自进入 Tab 顺序，查看子项不会修改选择。 */
function MenuBranch({
  label,
  labels,
  node,
  checkbox,
  count,
  expanded,
  onToggle,
  help,
  tools,
  filtered,
  children,
}: MenuBranchProps) {
  const t = useLabels('permissionTree');
  const id = useId();
  const [showTools, setShowTools] = useState(false);
  return (
    <div className={node ? 'ds-grant-menu-item' : 'ds-grant-menu-section'} data-perm-group={node?.id}>
      <div className="ds-grant-menu-row">
        <button
          type="button"
          className="ds-grant-menu-toggle"
          aria-label={expanded ? labels.collapse(label) : labels.expand(label)}
          aria-controls={id}
          aria-expanded={expanded}
          data-perm-toggle={node?.id}
          onClick={onToggle}
        >
          <Icon name="chevron-right" size={16} />
          <span>
            {node?.icon && <Icon name={node.icon} size={16} />}
            {node?.displayLabel ?? label}
          </span>
        </button>
        {checkbox}
        <span className="ds-grant-meta">
          <small>{count}</small>
          {help}
          {tools && (
            <IconButton
              variant="quiet"
              icon="sliders-horizontal"
              label={t.groupTools(label)}
              aria-expanded={showTools}
              aria-controls={`${id}-tools`}
              data-active={filtered || undefined}
              onClick={() => setShowTools(!showTools)}
            />
          )}
        </span>
      </div>
      {tools && (
        <div className="ds-grant-menu-tools" id={`${id}-tools`} hidden={!showTools}>
          {tools}
        </div>
      )}
      <div
        className="ds-grant-menu-children"
        id={id}
        role="group"
        aria-label={node ? labels.children(label) : label}
        hidden={!expanded}
      >
        {expanded && children}
      </div>
    </div>
  );
}

export function PermissionCards({
  nodes,
  cardTools,
  defaultSectionsCollapsed = false,
  labels,
  readOnly,
  onValueChange,
  mode,
  layout,
  direct,
  effective,
  inherited,
  open,
  setOpen,
  leafAttribute,
  className,
  ...rest
}: Props) {
  const t = useLabels('permissionTree');
  const locale = useLocale();
  const menu = layout === 'menu';
  const Search = menu ? SearchField : Input;
  const [orders, setOrders] = useState(new Map<string, SortState>());
  const [search, setSearch] = useState('');
  const [only, setOnly] = useState(false);
  const [tableSearch, setTableSearch] = useState(new Map<string, string>());
  const [closed, setClosed] = useState(
    () =>
      new Set(
        defaultSectionsCollapsed
          ? nodes.map((node) => node.section ?? labels.defaultSection ?? '').filter(Boolean)
          : [],
      ),
  );
  const [hiddenResults, setHiddenResults] = useState(new Set<string>());
  const query = search.trim().toLocaleLowerCase();
  const globalFilter = !!query || only;
  const sectionOf = (node: Node) => node.section ?? labels.defaultSection ?? '';
  const localQuery = (title: string) => tableSearch.get(title)?.trim().toLocaleLowerCase() ?? '';
  const sectionFiltered = (title: string) => globalFilter || !!localQuery(title);
  const locked = readOnly || !onValueChange;
  const canEdit = (n: Node) => !n.disabled && !n.required && !inherited.has(n.id);
  const chosen = (b: Branch) => effective.has(b.node.id);
  function collect(node: Node, local: string, parents: Node[] = []): Branch {
    const path = [...parents, node].map((n) => n.label).join(' › ');
    const self = mode === 'leaves' ? node.children === undefined : !node.groupOnly;
    const editable =
      self &&
      canEdit(node) &&
      !parents.some((p) =>
        mode === 'leaves'
          ? p.disabled
          : p.childPolicy === 'require-parent' && !p.groupOnly && !canEdit(p) && !effective.has(p.id),
      );
    const children = (node.children ?? []).map((n) => collect(n, local, [...parents, node]));
    const b: Branch = { node, path, parents, self, editable, children, items: [], matches: [] };
    b.items = [...(self ? [b] : []), ...children.flatMap((c) => c.items)];
    b.matches = b.items.filter((item) => {
      if (only && !chosen(item)) return false;
      const text = item.path.toLocaleLowerCase();
      return text.includes(query) && text.includes(local);
    });
    return b;
  }
  const roots = nodes.map((n) => collect(n, localQuery(sectionOf(n))));
  const visible = roots.filter((b) => b.matches.length);
  const sections = new Map<string, Branch[]>();
  if (labels.defaultSection) sections.set(labels.defaultSection, []);
  for (const root of roots) {
    const title = sectionOf(root.node);
    const group = sections.get(title) ?? [];
    if (root.matches.length) group.push(root);
    sections.set(title, group);
  }
  function branchKeys(b: Branch): string[] {
    return b.children.length && b.matches.length ? [b.node.id, ...b.children.flatMap(branchKeys)] : [];
  }
  const branchIds = visible.flatMap(branchKeys);
  const tables = [...sections].filter(([title, group]) => group.length || tableSearch.get(title));
  const titles = tables.map(([title]) => title).filter(Boolean);
  const filtering = globalFilter || titles.some((title) => localQuery(title));
  const collapse = titles.every((title) => !closed.has(title)) && branchIds.every((id) => open.has(id));
  function tableOpen(title: string) {
    return sectionFiltered(title) ? !hiddenResults.has('table:' + title) : !closed.has(title);
  }
  function toggleEntry(key: string, temporary: boolean) {
    const update = temporary ? setHiddenResults : setClosed;
    update((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }
  function sectionSearch(title: string) {
    const placeholder = menu ? t.searchGroup : t.searchSection;
    return (
      <Search
        className="ds-grant-search"
        type="search"
        placeholder={placeholder}
        aria-label={placeholder + ' · ' + title}
        onKeyDown={preventSearchSubmit}
        value={tableSearch.get(title) ?? ''}
        onChange={(event) => {
          const value = event.target.value;
          setTableSearch(new Map(tableSearch).set(title, value));
          setHiddenResults((prev) => {
            const next = new Set(prev);
            next.delete('table:' + title);
            for (const root of roots)
              if (sectionOf(root.node) === title) for (const entry of branchKeys(root)) next.delete('node:' + entry);
            return next;
          });
        }}
      />
    );
  }
  function foldButton(label: string, expanded: boolean, onClick: () => void) {
    return (
      <Button
        size="sm"
        variant="quiet"
        className="ds-grant-fold"
        aria-label={expanded ? labels.collapse(label) : labels.expand(label)}
        aria-expanded={expanded}
        onClick={onClick}
      >
        {expanded ? t.collapseSection : t.expandSection}
      </Button>
    );
  }
  const all = roots.flatMap((b) => b.items);
  const matches = visible.flatMap((b) => b.matches);
  const count = (a: Branch[]) => labels.count(a.filter(chosen).length, a.length);
  function sortedRows(group: Branch[], order?: SortState) {
    if (!order) return group;
    const sign = order.direction === 'ascending' ? 1 : -1;
    if (order.key === 'name') {
      const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
      return [...group].sort((a, b) => sign * collator.compare(a.node.label, b.node.label));
    }
    const totals = new Map(group.map((b) => [b, b.matches.filter(chosen).length]));
    return [...group].sort((a, b) => sign * ((totals.get(a) ?? 0) - (totals.get(b) ?? 0)));
  }
  function sortButton(title: string, key: 'name' | 'count', label: string) {
    const current = orders.get(title);
    const direction = current?.key === key ? current.direction : undefined;
    const caption = direction ? t.sortDirection(label, direction) : label;
    return (
      <Button
        variant="quiet"
        size="sm"
        icon={direction === 'ascending' ? 'arrow-up' : direction === 'descending' ? 'arrow-down' : 'chevrons-up-down'}
        pressed={!!direction}
        aria-label={caption}
        title={caption}
        onClick={() => {
          const next = new Map(orders);
          if (direction === 'descending') next.delete(title);
          else next.set(title, { key, direction: direction ? 'descending' : 'ascending' });
          setOrders(next);
        }}
      >
        {label}
      </Button>
    );
  }
  function change(items: Branch[], select: boolean) {
    if (locked) return;
    const next = new Set(direct);
    for (const b of items) {
      if (!b.editable) continue;
      if (select) {
        next.add(b.node.id);
        if (mode === 'permissions')
          for (const p of b.parents) {
            if (p.childPolicy === 'require-parent' && !p.groupOnly && canEdit(p)) next.add(p.id);
          }
      } else {
        next.delete(b.node.id);
        if (mode === 'permissions')
          for (const child of b.items) {
            if (child.editable) next.delete(child.node.id);
          }
      }
    }
    onValueChange(mode === 'leaves' ? all.filter((b) => next.has(b.node.id)).map((b) => b.node.id) : [...next]);
  }
  function check(a: Branch[], name: string, text?: ReactNode, single?: Branch) {
    const available = a.filter((b) => b.editable);
    const targets = !menu && available.length && !locked ? available : a;
    const checked = targets.length > 0 && targets.every(chosen);
    const mixed = !checked && a.some(chosen) && !single;
    const attrs = single && leafAttribute ? { [leafAttribute]: single.node.id } : {};
    return (
      <Checkbox
        {...attrs}
        checked={checked}
        indeterminate={mixed}
        aria-checked={mixed ? 'mixed' : checked}
        value={single?.node.id}
        name={single && mode === 'permissions' ? 'apps' : undefined}
        disabled={locked || !available.length}
        aria-label={name}
        aria-description={single?.node.description}
        onChange={() => change(available, !available.every(chosen))}
      >
        {text}
      </Checkbox>
    );
  }
  function help(b: Branch, group = false) {
    const description = b.node.description?.trim() || t.access(b.path);
    return (
      <HelpTip
        openOnClick
        text={group ? `${description} ${t.scope(b.matches.filter((c) => c.editable).length)}` : description}
      />
    );
  }
  function state(n: Node) {
    return (
      <>
        {n.highRisk && (
          <span className="ds-grant-risk">
            <Icon name="triangle-alert" size={14} />
            {t.risk}
          </span>
        )}
        {n.required && <small>{labels.required}</small>}
        {inherited.has(n.id) && <small>{labels.inherited}</small>}
        {n.disabled && !n.required && !inherited.has(n.id) && <small>{t.disabled}</small>}
      </>
    );
  }
  function menuLeaf(b: Branch, depth: number, entry = false) {
    const n = b.node;
    const entryLabel = entry && labels.selfLabel?.(depth - 1);
    return (
      <div className="ds-grant-menu-item" key={n.id} data-perm-group={entry ? undefined : n.id}>
        <div className="ds-grant-menu-row">
          {check(
            [b],
            entryLabel ? `${n.label} · ${entryLabel}` : n.label,
            <>
              {depth === 1 && n.icon && <Icon name={n.icon} size={16} />}
              {entryLabel || n.displayLabel || n.label}
            </>,
            b,
          )}
          <span className="ds-grant-meta">
            {state(n)}
            {help(b)}
          </span>
        </div>
      </div>
    );
  }
  function item(b: Branch, depth: number, filtered: boolean) {
    const n = b.node;
    const children = b.children.filter((c) => c.matches.length);
    const expanded = filtered ? !hiddenResults.has('node:' + n.id) : open.has(n.id);
    const toggle = () =>
      filtered
        ? toggleEntry('node:' + n.id, true)
        : setOpen(expanded ? [...open].filter((id) => id !== n.id) : [...open, n.id]);
    if (menu) {
      if (!b.children.length) return menuLeaf(b, depth);
      return (
        <MenuBranch
          key={n.id}
          node={n}
          label={n.label}
          labels={labels}
          checkbox={check(b.matches, labels.selectAll(n.label))}
          count={count(b.matches)}
          expanded={expanded}
          onToggle={toggle}
          help={help(b, true)}
        >
          {expanded && b.self && b.matches.includes(b) && menuLeaf(b, depth + 1, true)}
          {expanded && children.map((c) => item(c, depth + 1, filtered))}
        </MenuBranch>
      );
    }
    const branch = children.length > 0;
    const selfLabel = labels.selfLabel?.(depth);
    const title = depth === 1 ? 'root' : depth === 2 ? 'card' : 'node';
    const icon = depth === 1 && (
      <span className="ds-grant-icon">
        <Icon name={n.icon ?? 'folder'} size={18} />
      </span>
    );
    return (
      <div
        key={n.id}
        className={cx(`ds-grant-${title}`, depth === 1 && 'ds-grant-card')}
        data-perm-group={n.id}
        data-branch={b.children.length > 0 || undefined}
        data-expanded={(branch && expanded) || undefined}
        data-selected={(branch ? b.matches.every(chosen) : chosen(b)) || undefined}
      >
        <div className="ds-grant-row">
          {branch ? (
            <>
              {check(b.matches, labels.selectAll(n.label))}
              {icon}
              <button
                type="button"
                className="ds-grant-toggle"
                data-perm-toggle={n.id}
                aria-expanded={expanded}
                onClick={toggle}
              >
                {n.label}
              </button>
            </>
          ) : (
            <>
              {check(
                [b],
                n.label,
                <>
                  {icon}
                  {n.displayLabel ?? n.label}
                </>,
                b,
              )}
            </>
          )}
          <span className="ds-grant-meta">
            {branch ? <small>{count(b.matches)}</small> : state(n)}
            {branch && foldButton(n.label, expanded, toggle)}
            {help(b, branch)}
          </span>
        </div>
        {branch && expanded && (
          <div className="ds-grant-children">
            {b.self && b.matches.includes(b) && (
              <div className={depth === 1 ? 'ds-grant-card' : 'ds-grant-node'} data-selected={chosen(b) || undefined}>
                <div className="ds-grant-row">
                  {check(
                    [b],
                    selfLabel ? `${n.label} · ${selfLabel}` : n.label,
                    selfLabel ?? n.displayLabel ?? n.label,
                    b,
                  )}
                  <span className="ds-grant-meta">
                    {state(n)}
                    {help(b)}
                  </span>
                </div>
              </div>
            )}
            {children.map((c) => item(c, depth + 1, filtered))}
          </div>
        )}
      </div>
    );
  }
  return (
    <div {...rest} role="group" className={cx(menu ? 'ds-permission-menu' : 'ds-permission-cards', className)}>
      <div className="ds-grant-tools">
        <small>{count(all)}</small>
        {cardTools}
        <Search
          type="search"
          placeholder={t.search}
          aria-label={t.search}
          value={search}
          onKeyDown={preventSearchSubmit}
          onChange={(e) => {
            setSearch(e.target.value);
            setHiddenResults(new Set());
          }}
        />
        {!filtering && !!(branchIds.length || titles.length) && (
          <Button
            size="sm"
            onClick={() => {
              setClosed(new Set(collapse ? titles : []));
              setOpen(
                collapse ? [...open].filter((id) => !branchIds.includes(id)) : [...new Set([...open, ...branchIds])],
              );
            }}
          >
            {collapse ? t.fold : t.unfold}
          </Button>
        )}
        <Switch
          checked={only}
          onCheckedChange={(value) => {
            setOnly(value);
            setHiddenResults(new Set());
          }}
        >
          {t.selected}
        </Switch>
        {!locked && (
          <div className="ds-grant-bulk">
            {check(all, t.all, t.all)}
            <Button size="sm" onClick={() => change(all, false)}>
              {t.clear}
            </Button>
          </div>
        )}
        {!locked && query && !!matches.length && check(matches, t.matches, t.matches)}
      </div>
      {tables.map(([title, group]) => {
        const expanded = tableOpen(title);
        const targets = group.flatMap((b) => b.matches);
        const filtered = sectionFiltered(title);
        const toggle = () => toggleEntry(filtered ? 'table:' + title : title, filtered);
        const sort = group.length > 1 && (
          <>
            {sortButton(title, 'name', t.sortName)}
            {sortButton(title, 'count', t.sortCount)}
          </>
        );
        const rows = expanded && sortedRows(group, orders.get(title)).map((b) => item(b, 1, filtered));
        const empty = !group.length && (
          <div className="ds-grant-empty" role="status">
            {t.empty}
          </div>
        );
        if (menu) {
          if (!title) return <div key={title}>{rows}</div>;
          return (
            <MenuBranch
              key={title}
              label={title}
              labels={labels}
              checkbox={check(targets, labels.selectAll(title))}
              count={count(targets)}
              expanded={expanded}
              onToggle={toggle}
              filtered={!!localQuery(title) || orders.has(title)}
              tools={
                <>
                  {sectionSearch(title)}
                  {sort}
                </>
              }
            >
              {empty}
              {rows}
            </MenuBranch>
          );
        }
        return (
          <table
            key={title}
            data-closed={!expanded || undefined}
            className="ds-grant-table"
            aria-label={title || rest['aria-label']}
          >
            {title && (
              <thead>
                <tr>
                  <th scope="col" aria-sort={orders.get(title)?.direction}>
                    <div className="ds-grant-row">
                      {locked ? title : check(targets, labels.selectAll(title), title)}
                      <small>{count(targets)}</small>
                      {sectionSearch(title)}
                      <div className="ds-grant-sort">
                        {sort}
                        {foldButton(title, expanded, toggle)}
                      </div>
                    </div>
                  </th>
                </tr>
              </thead>
            )}
            {expanded && (
              <tbody>
                <tr>
                  <td>{empty || <div className="ds-grant-grid">{rows}</div>}</td>
                </tr>
              </tbody>
            )}
          </table>
        );
      })}
      {!tables.length && <div role="status">{t.empty}</div>}
    </div>
  );
}
