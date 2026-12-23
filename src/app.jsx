/**
 * Application shell. The sidebar, the viewport, and on the right the doodad
 * palette, an array's settings, the manual and the theme, as they are open -- up
 * to six columns, the viewport taking whatever the others leave. The list of
 * projects takes the place of the first two, the manual and the theme close
 * nothing.
 *
 * The array settings go outside the palette rather than beside it: a player
 * configuring an array with the palette open is asking for both, and the
 * palette keeps the place it already had.
 *
 * All are siblings of the viewport rather than children, which keeps their
 * inputs out of the viewport's keyboard shortcuts. see t10.
 */

import Sidebar from "./gui/sidebar.jsx";
import Viewport from "./viewport/viewport.jsx";
import { ArraySidebar } from "./gui/arrays.jsx";
import { DoodadPalette } from "./gui/palette.jsx";
import { ManualSidebar } from "./gui/manual.jsx";
import { NameClashDialog, ProjectsSidebar } from "./gui/projects.jsx";
import { ThemeSidebar } from "./gui/theme.jsx";
import { WelcomeDialog } from "./gui/welcome.jsx";

export default function App() {
  return (
    <>
      <Sidebar />
      <Viewport />
      <DoodadPalette />
      <ArraySidebar />
      <ProjectsSidebar />
      <ManualSidebar />
      <ThemeSidebar />
      <WelcomeDialog />
      <NameClashDialog />
    </>
  );
}
