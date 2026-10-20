import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";
import "./blue-glyph.css";
export default mount(App, { target: document.getElementById("app")! });
