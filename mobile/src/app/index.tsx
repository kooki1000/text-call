import { useAccount } from "../lib/account";
import { Home } from "../screens/Home";
import { Welcome } from "../screens/Welcome";

export default function Index() {
  const account = useAccount();
  return account ? <Home account={account} /> : <Welcome />;
}
