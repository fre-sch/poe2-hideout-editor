import { render } from "preact";
import App from "./app.jsx";
import * as projects from "./projects.js";
import * as theme from "./theme.js";

theme.start();
projects.start();
render(<App />, document.querySelector("main"));
