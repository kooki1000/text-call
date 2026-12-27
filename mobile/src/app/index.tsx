import { useAccount } from "../lib/account";
import { Friends } from "../screens/Friends";
import { Welcome } from "../screens/Welcome";

export default function Index() {
  const account = useAccount();
  return account ? <Friends account={account} /> : <Welcome />;
}
