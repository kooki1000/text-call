import { createFileRoute, redirect } from "@tanstack/react-router";

// Any other address goes to the start. A route of its own, since a "not found"
// screen would replace the root and no longer match the shell the page came in.
export const Route = createFileRoute("/$")({
  ssr: false,
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
