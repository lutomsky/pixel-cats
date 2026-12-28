import { expect, mock, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pixel-cats',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'pixel-cats', plugin: 'pixel-cats', glass: { blur: 12, opacity: 0.66 } },
} as const

test('the room is set at start, drawn on desktop, and /cats off is kept', async ($, on) => {
  let sets = 0
  let clears = 0
  mock.store(on)
  on('command.register', () => ({ value: { command: 'cats' } }))
  on('theme.set', () => { sets += 1; return { value: { isDrawn: true, requestId: 'backdrop' } } })
  on('theme.clear', () => { clears += 1; return { value: { isDrawn: false, reason: 'cleared' } } })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(sets).toBe(1)
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
  await ui.unmount()

  await $.command.run({ command: 'cats', args: 'off' })
  expect(clears).toBe(1)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(sets).toBe(1)
  await $.command.run({ command: 'cats', args: '' })
  expect(sets).toBe(2)
})
