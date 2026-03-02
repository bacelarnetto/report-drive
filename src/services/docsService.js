import axios from 'axios';

const DOCS = 'https://docs.googleapis.com/v1/documents';

export async function findPlaceholderIndex(docId, placeholder, h) {
  const { data } = await axios.get(`${DOCS}/${docId}`, { headers: h });
  for (const element of data.body.content) {
    if (!element.paragraph) continue;
    for (const el of element.paragraph.elements) {
      const text = el.textRun?.content ?? '';
      const pos = text.indexOf(placeholder);
      if (pos !== -1) {
        return {
          startIndex: el.startIndex + pos,
          endIndex: el.startIndex + pos + placeholder.length,
        };
      }
    }
  }
  return null;
}

export async function replacePlaceholderWithImage(docId, startIndex, endIndex, imageUrl, h) {
  await axios.post(`${DOCS}/${docId}:batchUpdate`, {
    requests: [
      {
        insertInlineImage: {
          uri: imageUrl,
          location: { index: startIndex },
          objectSize: {
            height: { magnitude: 200, unit: 'PT' },
            width: { magnitude: 300, unit: 'PT' },
          },
        },
      },
      {
        deleteContentRange: {
          range: { startIndex: startIndex + 1, endIndex: endIndex + 1 },
        },
      },
    ],
  }, { headers: h });
}
