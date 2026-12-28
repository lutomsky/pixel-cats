# Pixel Cats

A pixel-art room behind the chat in the Claude desktop app (Code tab). Five cats rest on shelves, a cat tree, a window sill and a bed, and now and then one gets up, walks or jumps somewhere else. In a light window it is day, in a dark window it is night.

- `/cats` turns the room on, `/cats off` turns it off, in this chat and in new ones.
- The room shows after the first message of a new chat.
- It reads nothing from your chats and sends nothing anywhere. It stores one value: whether the room is off.

## Install

In the Claude desktop app, click **+** next to the prompt box, then **Plugins**, then **Add marketplace** with `lutomsky/pixel-cats`, then **Add plugin**.

At the prompt of a Claude Code terminal session:

```
/plugin install pixel-cats --marketplace lutomsky/pixel-cats
```

From a shell:

```
claude plugin install pixel-cats --marketplace lutomsky/pixel-cats
```

In a terminal session, answer `y` to add the marketplace, then pick the user scope to have it in every session. The room itself draws in the desktop app.

## Change it

To change the art or the cats' timing, edit `art/gen.mjs`, run it in an empty folder, and put the `scene.svg` it writes into `hooks/scene.ts`.
