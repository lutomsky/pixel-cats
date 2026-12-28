import type { Register, ThemeSetArgs } from 'claude-code'

import { SCENE } from './scene'

const LOOK: ThemeSetArgs = {
  backdrop: { scene: 'pixel-cats', glass: { blur: 12, opacity: 0.66 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'cats',
      description: 'Pixel cats room: /cats turns it on, /cats off turns it off',
    })

    if ((await $.store.get('off')) !== true) {
      await $.theme.set(LOOK)
    }

    return next(e)
  })

  on('command.run', { command: 'cats' }, async ($, e) => {
    if (e.args.trim().toLowerCase() === 'off') {
      await $.store.set('off', true)
      await $.theme.clear()

      return { text: 'Cats room is off, here and in new chats. Type /cats to bring it back.' }
    }
    await $.store.set('off', false)
    const set = await $.theme.set(LOOK)

    return { text: set.isDrawn ? 'Cats room is on.' : `Cats room is on, but this window does not draw it: ${set.reason}` }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== 'pixel-cats') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="A pixel-art room where cats jump between shelves" isInteractive />
  })
}
