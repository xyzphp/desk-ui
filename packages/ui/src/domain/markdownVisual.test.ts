import { describe, expect, it } from 'vitest';
import {
  serializeVisualMarkdown,
  serializeVisualMarkdownSelection,
  updateVisualMarkdownImages,
} from './markdownVisual';

const media = {
  'project-file:1': { url: '/files/1', image: true },
  'project-file:2': { url: '/files/2', image: true },
  'project-file:3': { url: '/files/3', image: false },
};

describe('Markdown visual editing', () => {
  it('maps a text selection in rendered rich text back to Markdown offsets', () => {
    const root = document.createElement('article');
    const paragraph = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = 'Alpha';
    const text = document.createTextNode(' beta');
    paragraph.append(strong, text);
    root.append(paragraph);
    document.body.append(root);
    const range = document.createRange();
    range.setStart(text, 2);
    range.setEnd(text, 4);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

    try {
      expect(serializeVisualMarkdownSelection(root, {})).toEqual({ value: '**Alpha** beta', start: 11, end: 13 });
    } finally {
      root.remove();
    }
  });

  it('serializes only authorized private image references and ignores editor controls', () => {
    const root = document.createElement('article');
    const paragraph = document.createElement('p');
    paragraph.append(document.createTextNode('Plan '));
    const image = document.createElement('img');
    image.setAttribute('data-md-file', 'project-file:1');
    image.setAttribute('src', '/files/1');
    image.setAttribute('alt', 'diagram');
    image.setAttribute('width', '240');
    image.setAttribute('data-md-columns', '2');
    paragraph.append(image);
    const resize = document.createElement('button');
    resize.setAttribute('data-md-editor-ui', '');
    resize.textContent = 'Resize';
    root.append(paragraph, resize);

    expect(serializeVisualMarkdown(root, media)).toBe('Plan ![diagram](project-file:1 =240 row=2)');
    image.removeAttribute('alt');
    expect(serializeVisualMarkdown(root, media, undefined, 'Picture')).toContain('![Picture](project-file:1');
  });

  it('resizes one image, sets the selected gallery layout, and merges adjacent image-only paragraphs', () => {
    const source = '![one](project-file:1)\n\n![two](project-file:2)\n\nNotes';

    expect(updateVisualMarkdownImages(source, media, 0, [0, 1], { width: 360, columns: 2 })).toBe(
      '![one](project-file:1 =360 row=2)\n![two](project-file:2 row=2)\n\nNotes',
    );
  });

  it('keeps non-image paragraphs between images separate when applying a gallery layout', () => {
    const source = '![one](project-file:1)\n\nCaption\n\n![two](project-file:2)';

    expect(updateVisualMarkdownImages(source, media, 0, [0, 1], { columns: 2 })).toBe(
      '![one](project-file:1 row=2)\n\nCaption\n\n![two](project-file:2 row=2)',
    );
  });
});
