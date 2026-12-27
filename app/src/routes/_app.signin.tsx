import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useAccount } from "../account/client";
import { SignIn } from "../screens/SignIn";

export const Route = createFileRoute("/_app/signin")({ component: SignInRoute });

function SignInRoute() {
  const navigate = useNavigate();
  const { account } = useAccount();
  // Over plain HTTP the server would refuse.
  if (account || !window.isSecureContext) return <Navigate to="/call" replace />;
  return <SignIn onDone={() => void navigate({ to: "/call", replace: true })} />;
}
