import { describe, expect, it } from 'vitest';
import { matchesSearch, searchRank } from './search';

describe('matchesSearch', () => {
  it('支持中文、API 大小写、全角字符与多词交集，不解释正则或 HTML', () => {
    const text = '搜索选择器 Combobox query 输入过滤';
    expect(matchesSearch(text, '选择 COMBOBOX')).toBe(true);
    expect(matchesSearch(text, 'Ｃｏｍｂｏｂｏｘ')).toBe(true);
    expect(matchesSearch(text, 'query 不存在')).toBe(false);
    expect(matchesSearch(text, '[.*]')).toBe(false);
    expect(matchesSearch(text, '   ')).toBe(true);
  });
});

describe('searchRank', () => {
  it('名称相同、开头、词首、包含和说明依次靠后，缺少关键词时不算命中', () => {
    const ranks = [
      searchRank('Files', 'ｆｉｌｅｓ'),
      searchRank('Files and folders', 'files'),
      searchRank('Open files', 'files'),
      searchRank('Profiles', 'files'),
      searchRank('文件管理', '文档', '文档 附件'),
    ];
    expect(ranks.every((rank, index) => index === 0 || rank! > ranks[index - 1]!)).toBe(true);
    expect(searchRank('文件管理', '管理 文件')).toBeDefined();
    expect(searchRank('文件管理', '文件 不存在', '附件')).toBeUndefined();
    expect(searchRank('文件管理', '  ')).toBe(0);
  });
});
