import { describe, expect, it } from 'vitest'
import { firstSentence, richText, richTextToPlain } from './rich-text'

describe('richText', () => {
  it('makes one paragraph per string', () => {
    expect(richText('One', 'Two').content).toHaveLength(2)
  })

  it('makes an empty paragraph without an empty text node', () => {
    expect(richText('').content).toEqual([{ type: 'paragraph' }])
  })
})

describe('richTextToPlain', () => {
  it('gives an empty string for null, undefined and an empty document', () => {
    expect(richTextToPlain(null)).toBe('')
    expect(richTextToPlain(undefined)).toBe('')
    expect(richTextToPlain({ type: 'doc' })).toBe('')
    expect(richTextToPlain(richText(''))).toBe('')
  })

  it('reads one paragraph', () => {
    expect(richTextToPlain(richText('Hello there'))).toBe('Hello there')
  })

  it('joins paragraphs with a space', () => {
    expect(richTextToPlain(richText('First.', 'Second.'))).toBe('First. Second.')
  })

  it('joins list items with a space and turns line breaks into spaces', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Milk' }] }] },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Eggs' }, { type: 'hardBreak' }, { type: 'text', text: 'and flour' }],
                },
              ],
            },
          ],
        },
      ],
    }
    expect(richTextToPlain(doc)).toBe('Milk Eggs and flour')
  })
})

describe('firstSentence', () => {
  it('stops after the first period', () => {
    expect(firstSentence(richText('Call the venue. Then book.'))).toBe('Call the venue.')
  })

  it('stops after a question mark', () => {
    expect(firstSentence(richText('Why now? Because it is time.'))).toBe('Why now?')
  })

  it('stops after an exclamation mark across paragraphs', () => {
    expect(firstSentence(richText('Done!', 'More'))).toBe('Done!')
  })

  it('returns the whole text when there is no sentence end', () => {
    expect(firstSentence(richText('No end here'))).toBe('No end here')
  })

  it('returns an empty string for an empty document', () => {
    expect(firstSentence(null)).toBe('')
  })
})
