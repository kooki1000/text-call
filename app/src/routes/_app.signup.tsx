import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useAccount } from "../account/client";
import { SignUp } from "../screens/SignUp";

export const Route = createFileRoute("/_app/signup")({ component: SignUpRoute });

function SignUpRoute() {
  const navigate = useNavigate();
  const { account } = useAccount();
  // Over plain HTTP the server would refuse.
  if (account || !window.isSecureContext) return <Navigate to="/call" replace />;
  return <SignUp onDone={() => void navigate({ to: "/call", replace: true })} />;
}
