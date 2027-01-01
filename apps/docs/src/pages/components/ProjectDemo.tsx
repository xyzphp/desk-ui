import { useState } from 'react';
import {
  DocumentPane, Field, IconButton, Input, List, ListItem, MessageComposer, Sidebar, SplitLayout, Toolbar, useDesktop,
} from '@xyzos/desk-ui';

export function ProjectDemo({ chat = false }: { chat?: boolean }) {
  const { phone } = useDesktop();
  const [detail, setDetail] = useState(false);
  const [selected, setSelected] = useState(0);
  const [drafts, setDrafts] = useState(['', '']);
  const [messages, setMessages] = useState<string[][]>([[], []]);
  const names = ['官网改版', '产品设计'];
  const label = chat ? '会话列表' : '项目管理';
  const update = (text: string) => setDrafts((prev) => prev.map((value, i) => i === selected ? text : value));
  return (
    <SplitLayout data-phone-pane={phone ? detail ? 'detail' : 'list' : undefined} sidebar={
      <Sidebar title={label}>
        <List>{names.map((name, i) => (
          <ListItem key={name} title={name} selected={selected === i}
            onSelect={() => { setSelected(i); setDetail(true); }} />
        ))}</List>
      </Sidebar>
    }>
      <Toolbar>
        {phone && <IconButton icon="chevron-left" label={label} variant="quiet" onClick={() => setDetail(false)} />}
        {names[selected]}
      </Toolbar>
      <DocumentPane>
        {chat ? messages[selected]?.map((text, i) => <p key={i}>{text}</p>) :
          <Field label="项目简介"><Input value={drafts[selected]} onChange={(e) => update(e.target.value)} /></Field>}
      </DocumentPane>
      {chat && <MessageComposer label="消息内容" labels={{ send: '发送', sending: '发送中', stop: '停止' }} value={drafts[selected]} onValueChange={update}
        onSend={(text) => {
          setMessages((prev) => prev.map((items, i) => i === selected ? [...items, text] : items));
          update('');
        }} />}
    </SplitLayout>
  );
}
