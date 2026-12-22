import { render } from "preact";
import App from "./app.jsx";
import * as projects from "./projects.js";

projects.start();
render(<App />, document.querySelector("main"));
