import { describe, expect, it } from 'vitest'
import { LABELS, labelsFor, mergeLabels } from './labels'

describe('labels', () => {
  it('takes each word from the last layer that has it, else in English', () => {
    expect(labelsFor('combobox')).toEqual(LABELS.combobox)
    expect(labelsFor('combobox', { clear: 'a', open: 'b' }, undefined, { open: 'c', empty: undefined })).toEqual({
      ...LABELS.combobox,
      clear: 'a',
      open: 'c',
    })
    expect(LABELS.combobox.clear).toBe('Clear')
  })

  it('an inner provider adds to the outer one, word by word', () => {
    const above = { drawer: { close: 'a' }, select: { search: 'b', empty: 'c' } }
    expect(mergeLabels(above, undefined)).toBe(above)
    expect(mergeLabels(above, { select: { empty: 'd' }, toast: { close: 'e' } })).toEqual({
      drawer: { close: 'a' },
      select: { search: 'b', empty: 'd' },
      toast: { close: 'e' },
    })
    expect(mergeLabels(above, { drawer: { close: undefined } }).drawer).toEqual({ close: 'a' })
  })

  it('the ones that take a number or a name', () => {
    const { chip, grid, table, treeSelect, multiSelect, pagination, pageStrip, avatarGroup, datePicker } = LABELS
    expect(LABELS.dateRangePicker.pattern('dd.mm.yyyy')).toBe('dd.mm.yyyy')
    expect(LABELS.timePicker.pattern('hh:mm')).toBe('hh:mm')
    expect(datePicker.pattern('dd.mm.yyyy')).toBe('dd.mm.yyyy')
    expect([chip.remove('Docs'), chip.remove()]).toEqual(['Remove Docs', 'Remove'])
    expect([grid.tile('a', '2×1'), grid.page(2), grid.at(1, 2, 3)]).toEqual([
      'a, 2×1',
      'Page 2',
      'Column 1, row 2, page 3',
    ])
    expect([grid.notSupported('2×1'), grid.pickedUp('a'), grid.dropped('a')]).toEqual([
      '2×1 not supported',
      'a picked up.',
      'a dropped.',
    ])
    expect([grid.resized('a', '2×1'), grid.tileLocked('a')]).toEqual(['a is now 2×1.', 'a is locked.'])
    expect([table.selectRow('Ann'), table.range(1, 10, 57)]).toEqual(['Select Ann', '1–10 of 57'])
    expect([treeSelect.count(2, 5), multiSelect.count(2, 5), avatarGroup.more(3)]).toEqual([
      '2 of 5',
      '2 / 5',
      '3 more',
    ])
    expect([pagination.page(2), pageStrip.page(2), pageStrip.number(2)]).toEqual(['Page 2', 'Page 2', '2'])
  })
})
