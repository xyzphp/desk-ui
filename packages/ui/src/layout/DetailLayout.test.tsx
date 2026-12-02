import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DetailLayout, DetailSection } from './DetailLayout';
import { Panel, Property, PropertySheet } from './Layout';

describe('DetailLayout / DetailSection', () => {
  it('标题命名整页，正文小节自动使用下一级标题', () => {
    render(
      <DetailLayout
        title="世界时钟"
        description="多个时区并排显示"
        meta={<span>工具</span>}
        actions={<button type="button">安装</button>}
        headingLevel={1}
      >
        <DetailSection title="介绍">正文</DetailSection>
      </DetailLayout>,
    );
    expect(screen.getByRole('article', { name: '世界时钟' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: '世界时钟' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '介绍' })).toHaveTextContent('正文');
    expect(screen.getByRole('heading', { level: 2, name: '介绍' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '安装' })).toBeInTheDocument();
  });

  it('默认二级标题；信息栏与紧凑属性表按顺序渲染名称和值', () => {
    render(
      <DetailLayout
        title="服务状态"
        aside={
          <Panel title="信息">
            <PropertySheet density="compact" data-testid="facts">
              <Property label="许可证">MIT</Property>
              <Property label="作者">示例作者</Property>
            </PropertySheet>
          </Panel>
        }
      >
        <DetailSection title="版本">1.0.0</DetailSection>
      </DetailLayout>,
    );
    expect(screen.getByRole('heading', { level: 2, name: '服务状态' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '版本' })).toBeInTheDocument();
    expect(screen.getByTestId('facts')).toHaveTextContent('许可证MIT作者示例作者');
  });

  it('页签正文与信息栏共用布局行，状态在页签上方且切换保留信息栏', async () => {
    const user = userEvent.setup();
    render(
      <DetailLayout
        title="服务状态"
        tabs={{
          'aria-label': '详情分区',
          items: [
            { value: 'overview', label: '介绍', content: <Panel>介绍正文</Panel> },
            { value: 'versions', label: '版本', content: <Panel>版本记录</Panel> },
          ],
        }}
        aside={<Panel title="信息">共享摘要</Panel>}
      >
        <p role="status">信息已更新</p>
      </DetailLayout>,
    );
    const panel = screen.getByRole('tabpanel', { name: '介绍' });
    const body = panel.querySelector('.ds-detail-body.has-aside');
    const aside = within(panel).getByText('共享摘要');
    expect(body).toContainElement(within(panel).getByText('介绍正文'));
    expect(body).toContainElement(aside);
    expect(body).not.toContainElement(screen.getByRole('tablist', { name: '详情分区' }));
    expect(panel).not.toContainElement(screen.getByRole('status'));

    await user.click(screen.getByRole('tab', { name: '介绍' }));
    await user.keyboard('{ArrowRight}');
    const versions = screen.getByRole('tabpanel', { name: '版本' });
    expect(within(versions).getByText('版本记录')).toBeInTheDocument();
    expect(within(versions).getByText('共享摘要')).toBe(aside);
    expect(screen.getByRole('tab', { name: '版本' })).toHaveFocus();
  });
});
