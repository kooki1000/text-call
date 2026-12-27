import { useLocalSearchParams } from "expo-router";
import { CallPage } from "../../screens/CallPage";

/** A call, at the same path as on the website. */
export default function Call() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CallPage key={id} id={id} />;
}
