import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useAccount } from "../account/client";
import { Account } from "../screens/Account";
import { Screen } from "../ui/Screen";

export const Route = createFileRoute("/_app/account")({ component: AccountRoute });

function AccountRoute() {
  const navigate = useNavigate();
  const { loading, account } = useAccount();
  if (loading) return <Screen />;
  if (!account) return <Navigate to="/call" replace />;
  return <Account account={account} onSignedOut={() => void navigate({ to: "/call", replace: true })} />;
}
