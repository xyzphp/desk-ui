const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase();
const words = (query: string) => normalize(query).trim().split(/\s+/).filter(Boolean);

/** 本地文本匹配：全角归一、忽略大小写，空白分隔的关键词全部命中。 */
export function matchesSearch(text: string, query: string) {
  const source = normalize(text);
  return words(query).every((word) => source.includes(word));
}

/**
 * 命中程度，越小越靠前；有关键词没命中时返回 undefined，规则与 matchesSearch 相同。
 * 依次为名称相同、名称开头、单词开头、名称包含，最后是说明和别名。
 */
export function searchRank(label: string, query: string, details = '') {
  const name = normalize(label).trim();
  const list = words(query);
  if (!list.length || name === list.join(' ')) return 0;
  const extra = normalize(details);
  let rank = 0;
  for (const word of list) {
    const at = name.indexOf(word);
    if (at === 0) rank += 1;
    else if (at > 0) rank += startsWord(name, word) ? 2 : 3;
    else if (extra.includes(word)) rank += 10;
    else return undefined;
  }
  return rank;
}

/** 名称中任一处以该词开头：前一个字符不是文字或数字。 */
function startsWord(name: string, word: string) {
  for (let at = name.indexOf(word); at >= 0; at = name.indexOf(word, at + 1))
    if (at > 0 && !/[\p{L}\p{N}]/u.test(name[at - 1]!)) return true;
  return false;
}
