import { useState } from 'react';
import { Button, Desktop, ToastProvider, ToastViewport, useToast } from '@xyzos/desk-ui';

function ToastActions() {
  const toast = useToast();
  const [last, setLast] = useState('尚无关闭事件');
  return <div style={{ padding: 20, position: 'relative', color: 'var(--text)' }}>
    <Button onClick={() => toast.notify({
      title: '保存完成', message: '悬停或聚焦关闭按钮可暂停计时。', tone: 'success',
      onClose: (reason) => setLast(`关闭原因：${reason}`),
    })}>普通消息</Button>{' '}
    <Button onClick={() => toast.notify({ title: '操作失败', message: '请检查输入后重试。', tone: 'error', duration: 0 })}>
      持续错误消息
    </Button>{' '}
    <Button onClick={() => { for (let index = 1; index <= 4; index++) toast.notify({ title: `排队消息 ${index}`, duration: 3000 }); }}>
      连续加入四条
    </Button>{' '}
    <Button onClick={() => toast.notify({ title: '请留意保存状态', tone: 'warning' })}>警告消息</Button>{' '}
    <Button onClick={() => {
      toast.notify({ id: 'demo-export', title: '正在导出', message: '报表.xlsx', busy: true });
      window.setTimeout(() => toast.notify({ id: 'demo-export', title: '已导出', message: '报表.xlsx', tone: 'success' }), 2000);
    }}>处理中到完成</Button>{' '}
    <Button onClick={() => toast.notify({
      title: '已移入回收站', message: '报表.xlsx',
      action: { label: '撤销', onAction: () => setLast('已撤销') },
    })}>带撤销按钮</Button>{' '}
    <Button onClick={toast.clear}>清空</Button>
    <p role="status">{last}</p>
  </div>;
}

export function ToastDemo() {
  const [liquid, setLiquid] = useState(true);
  return (
    <ToastProvider desktopViewport maxVisible={2}>
      <Button onClick={() => setLiquid(!liquid)}>切换到{liquid ? '毛玻璃' : '液态玻璃'}</Button>
      <ToastActions />
      <Desktop wallpaper="sonoma" cardStyle={liquid ? 'liquid' : 'frosted'} style={{ height: 260, transform: 'translateZ(0)' }}>
        <ToastViewport />
      </Desktop>
    </ToastProvider>
  );
}
