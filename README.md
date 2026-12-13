# hub
[Visitor presence setup](presence/)

### Placing a portal in another A-Frame scene

Load `js/portals.js` after A-Frame. Place portals at runtime using plain data;
position is the centre of the base, and rotation is in degrees:

```js
const scene = document.querySelector("a-scene");
const portal = WorldPortals.place(scene, {
  name: "garden", url: "https://greenhouse.arteeh.com/",
  title: "Greenhouse", image: "/cards/garden.jpg", color: "#3dffa8",
  position: {x: 2, y: 0, z: -4}, rotation: {x: 0, y: 45, z: 0},
});
portal.addEventListener("portal-enter", ({detail}) => location.assign(detail.url));
// Later: portal.remove();
```

The event bubbles once per outside-to-inside transition by the local camera.
The component renders and detects entry; the host decides whether to travel.
Placement doesn't broadcast anything. A future host can validate destinations
and share placement data without sharing another player's entry or navigation.

### Visiting together

Open **M** or **left Y**. Personal settings can come from the optional extension or picker.
Jump with **Space** or **right A**. In **People**, **Hear others** starts on. The microphone stays off until you choose On or Push-to-talk (hold V / left X). Mute or block individual visitors there. In **Avatars**,
offer a public URL or a stripped nearby copy. Recipients choose whether to load it and can
copy the file. Only share models you have the right to redistribute.

Choose **Saved sites → Place portal**, then **Only me**, **Anyone here** or **Friends**. The last confirmed audience is marked next time. Each visitor confirms their own travel.
See [A-Worlds](https://github.com/arteeh/a-worlds/tree/master/libraries) for library sources.

**Identity** is optional. [Install the personal client](https://github.com/arteeh/a-worlds/tree/master/extension), generate a local key and enable Identity per site. Compare fingerprints and confirm requests in both toolbar popups before using friends-only delivery. This does not make the destination private.
