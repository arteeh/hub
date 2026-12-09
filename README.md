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
