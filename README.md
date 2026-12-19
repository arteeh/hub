# hub

[Welcome Lounge](https://lounge.a-worlds.org/) · [Town Square & Avatar Quarter](https://square.a-worlds.org/) · [Personal Hub](https://arteeh.com/) · [Visitor presence setup](presence/)

### Placing a static portal in an A-Frame scene

Load `js/aw/portals.js` after A-Frame and attach `aw-portal` to an `<a-entity>`:

```html
<a-entity
  position="2 0 -4"
  rotation="0 45 0"
  aw-portal="name: garden; url: https://greenhouse.a-worlds.org/; title: Greenhouse; subtitle: greenhouse.a-worlds.org; preview: /cards/garden.jpg; color: #3dffa8; vr: true"
>
</a-entity>
```

`aw-portal` automatically bootstraps `aw-portals` on the scene, renders static portals with the shared shader/model cascade, never broadcasts them to peers, and emits cancelable `aw-portal-enter` events on deliberate confirmation.

### Visiting together

Open **M** or **left Y**. Visit as a guest or use the optional extension.
Jump with **Space** or **right A**. In **People**, **Hear others** starts on. The microphone stays off until you choose On or Push-to-talk (hold V / left X). Mute or block individual visitors there. In **Avatars**,
offer a public URL or a stripped nearby copy. Recipients choose whether to load it and can
copy the file. Only share models you have the right to redistribute.

Choose **Saved sites → Place portal**, then **Only me**, **Anyone here** or **Friends**. The last confirmed audience is marked next time. Each visitor confirms their own travel.
See [A-Worlds](https://github.com/arteeh/a-worlds/tree/master/libraries) for library sources.

Accounts are optional. [Install the personal client](https://github.com/arteeh/a-worlds/tree/master/extension), create an account and enable Account access per site. Compare fingerprints and confirm requests in both toolbar popups before using friends-only delivery. This does not make the destination private.

### Rotating Featured Sites in Town Square

Edit `square/featured.json` to update the portals shown in Town Square's East **Featured Sites** pavilion (1 to 6 entries). Each entry takes a destination `url`, accent `color`, optional `preview` image path, `vr` flag, `model` mode, and optional `title` (omit `title` so the portal automatically reads the destination page's HTML `<title>`). The pavilion arranges active slots symmetrically across its outer arc and leaves unused bays decorative.

## Cloudflare Workers

Connect this repository to Workers Builds on master. Each Worker uses its own root directory `workers/<site>`, name `aw-<site>`, blank build command and default `npx wrangler deploy`. Watch the full repository because the published sites share browser scripts, previews and directory metadata. Wrangler invokes the Node packaging script; it copies only public assets and normalizes paths for standalone hosts. No bundler or framework is needed. Run `bun workers/publish.mjs` to stage all static sites locally. Each output is in its ignored `public/` directory. Serve one with `npx wrangler dev` from its Worker root.

The hub keeps the portfolio, Nostr and Flathub verification files and redirects old world paths. The forward Worker handles the .com aliases and sends the A-Worlds apex to Town Square. Greenhouse deploys independently. Every multiplayer origin has its own allowed room on the signalling service.
