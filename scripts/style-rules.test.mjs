import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkScript, checkStyleSheet, declarations } from './style-rules.mjs';

/** 把一条声明包进规则块，返回问题文字列表。 */
function css(declaration, options) {
  return checkStyleSheet(`.x {\n  ${declaration}\n}`, options).map((problem) => problem.message);
}

function code(line, options) {
  return checkScript(line, options).map((problem) => problem.message);
}

describe('declarations', () => {
  it('跳过注释并保留行号', () => {
    const text = '.a {\n  /* font-size: 10px; */\n  color: var(--text);\n}\n.b { font-size: 11px; }';
    assert.deepEqual(
      declarations(text).map(({ property, line }) => [property, line]),
      [
        ['color', 3],
        ['font-size', 5],
      ],
    );
  });

  it('字符串与括号里的分号不拆分', () => {
    const [first] = declarations('.a { content: "a; b"; background: url(data:x;y); }');
    assert.equal(first.value, '"a; b"');
  });
});

describe('字号', () => {
  it('放行档位与全局关键字', () => {
    for (const value of ['12px', '13px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', 'inherit']) {
      assert.deepEqual(css(`font-size: ${value};`), [], value);
    }
  });

  it('拦截小于 12px 并提示改用 HelpTip', () => {
    assert.match(css('font-size: 11px;')[0], /小于 12px.*HelpTip/);
  });

  it('拦截档位外的取值', () => {
    assert.match(css('font-size: 15px;')[0], /不在档位内/);
  });

  it('拦截相对单位与字号关键字', () => {
    assert.match(css('font-size: 0.85em;')[0], /相对单位/);
    assert.match(css('font-size: smaller;')[0], /关键字/);
  });

  it('检查表达式中的每个像素值', () => {
    assert.match(css('font-size: calc(10px + 1vw);')[0], /10px/);
    assert.deepEqual(css('font-size: clamp(12px, 2vw, 16px);'), []);
  });

  it('检查 var() 的回退值', () => {
    assert.match(css('font-size: var(--x, 11px);')[0], /小于 12px/);
    assert.deepEqual(css('font-size: var(--x);'), []);
  });

  it('检查 font 简写，跳过行高', () => {
    assert.match(css('font: 600 11px/1.4 sans-serif;')[0], /小于 12px/);
    assert.deepEqual(css('font: 600 13px/1.4 var(--font);'), []);
  });
});

describe('圆角', () => {
  it('放行令牌、0、百分比与胶囊', () => {
    for (const value of [
      'var(--ds-radius-md)',
      'var(--radius)',
      '0',
      '50%',
      '999px',
      'var(--ds-radius-md) var(--ds-radius-md) 0 0',
      'calc(var(--ds-radius-lg) - 2px)',
    ]) {
      assert.deepEqual(css(`border-radius: ${value};`), [], value);
    }
  });

  it('拦截裸像素、像素回退值与只乘比例的写法', () => {
    for (const value of ['8px', 'var(--foo, 6px)', 'calc(8px * var(--ds-radius-scale))']) {
      assert.match(css(`border-radius: ${value};`)[0], /应引用令牌/, value);
    }
  });
});

describe('色值', () => {
  it('拦截十六进制、颜色函数与颜色名', () => {
    assert.match(css('color: #fff;')[0], /令牌/);
    assert.match(css('color: rgb(0 0 0 / 10%);')[0], /color-mix/);
    assert.match(css('color: white;')[0], /颜色名 white/);
  });

  it('放行令牌、color-mix、遮罩与字符串内容', () => {
    assert.deepEqual(css('color: var(--text);'), []);
    assert.deepEqual(css('background: color-mix(in srgb, var(--ds-shade) 20%, transparent);'), []);
    assert.deepEqual(css('mask-image: linear-gradient(black, transparent);'), []);
    assert.deepEqual(css('content: "white";'), []);
  });

  it('登记的素材文件可关闭色值检查', () => {
    assert.deepEqual(css('color: #fff;', { colors: false }), []);
  });
});

describe('!important', () => {
  it('样式表中拦截', () => {
    assert.match(css('display: none !important;')[0], /禁止 !important/);
  });

  it('代码只拦截字符串里的写法', () => {
    assert.match(code("const style = 'display: none !important';")[0], /禁止 !important/);
    assert.deepEqual(code('// 不用 !important'), []);
  });
});

describe('带前缀的模糊写法', () => {
  it('-webkit- 写在标准写法后面时拦截', () => {
    assert.match(
      css('backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);')[0],
      /写在 backdrop-filter 前面/,
    );
    assert.deepEqual(css('-webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);'), []);
  });
});

describe('内联样式', () => {
  it('字号按档位检查，数字按 px 计', () => {
    assert.match(code('const a = { fontSize: 11 };')[0], /小于 12px/);
    assert.match(code("const a = { fontSize: '0.8em' };")[0], /相对单位/);
    assert.deepEqual(code('const a = { fontSize: 13 };'), []);
    assert.deepEqual(code('const a = { fontSize: `${size}px` };'), []);
  });

  it('圆角必须引用令牌', () => {
    assert.match(code('const a = { borderRadius: 8 };')[0], /圆角令牌/);
    assert.deepEqual(code("const a = { borderRadius: 'var(--ds-radius-sm)' };"), []);
    assert.deepEqual(code('const a = { borderRadius: 0 };'), []);
  });

  it('拦截字符串里的色值，可按文件关闭', () => {
    assert.match(code("const a = { color: '#fff' };")[0], /色值/);
    assert.match(code("const shadow = 'rgba(0, 0, 0, 0.2)';")[0], /色值/);
    assert.deepEqual(code("const a = { color: '#fff' };", { colors: false }), []);
    assert.deepEqual(code("document.querySelector('#todo');"), []);
  });
});
