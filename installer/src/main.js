import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";

// The look is ewe's design system, compiled in (src/tokens.css: Ewe Dark
// with the default accent — what the live desktop and a fresh install open
// on). Until 0.19 this pinned the retired blue (#0a84ff) over Tailwind's
// zinc greys.

// Svelte 5: components are not classes — `new App(...)` throws and leaves a
// blank window. mount() is the v5 entry point.
const app = mount(App, { target: document.getElementById("app") });

export default app;
