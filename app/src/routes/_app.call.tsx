import { createFileRoute } from "@tanstack/react-router";
import { useAccount } from "../account/client";
import { Friends } from "../screens/Friends";
import { Home } from "../screens/Home";
import { Screen } from "../ui/Screen";

export const Route = createFileRoute("/_app/call")({ component: Start });

/** Friends once signed in, and the name and New call before. */
function Start() {
  // Without HTTPS there is no signing in, so there is nothing to wait for.
  return window.isSecureContext ? <SignedInOrNot /> : <Home />;
}

function SignedInOrNot() {
  const { loading, account } = useAccount();
  if (loading) return <Screen />;
  return account ? <Friends account={account} /> : <Home />;
}
