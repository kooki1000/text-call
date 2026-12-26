import { useViewport } from "./lib/useViewport";
import { callId, useRoute } from "./route";
import { CallPage } from "./screens/CallPage";
import { Home } from "./screens/Home";

export function App() {
  useViewport();
  const [path, navigate] = useRoute();
  const id = callId(path);
  return id ? <CallPage key={id} id={id} navigate={navigate} /> : <Home navigate={navigate} />;
}
