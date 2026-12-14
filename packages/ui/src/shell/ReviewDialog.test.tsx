import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { CheckboxGroup } from '../primitives/CheckboxGroup';
import { Radio, RadioGroup } from '../primitives/Radio';
import { Button } from '../primitives/Button';
import { ReviewDialog, ReviewSection } from './ReviewDialog';

it('卡片选择保留键盘行为，底部按钮提交关联表单并排除禁用项', async () => {
  const user = userEvent.setup();
  const submit = vi.fn();
  render(
    <ReviewDialog
      open
      title="预览"
      onCancel={vi.fn()}
      footer={
        <Button type="submit" form="export">
          确认
        </Button>
      }
    >
      <form
        id="export"
        onSubmit={(event) => {
          event.preventDefault();
          submit([...new FormData(event.currentTarget).entries()]);
        }}
      >
        <ReviewSection title="设置" icon="file-text">
          <RadioGroup label="范围" variant="card" name="range" defaultValue="one">
            <Radio value="one">当前</Radio>
            <Radio value="all">全部</Radio>
          </RadioGroup>
          <CheckboxGroup
            label="附件"
            name="extra"
            variant="card"
            defaultValue={['old']}
            options={[
              { value: 'old', label: '停用', disabled: true },
              { value: 'chart', label: '图表' },
            ]}
          />
        </ReviewSection>
      </form>
    </ReviewDialog>,
  );
  await user.click(screen.getByLabelText('当前'));
  await user.keyboard('{ArrowRight}');
  await user.click(screen.getByText('图表'));
  await user.click(screen.getByText('确认'));
  expect(submit).toHaveBeenCalledWith([
    ['range', 'all'],
    ['extra', 'chart'],
  ]);
});
