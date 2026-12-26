import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "../../../console/src/style.css";
import Hardware from "../../../console/src/Hardware";
createRoot(document.getElementById("root")!).render(<Hardware />);
