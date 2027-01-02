import { Redirect, useLocalSearchParams } from "expo-router";
import { isCallId } from "../../../../shared/protocol";
import { CallPage } from "../../screens/CallPage";

/** A call, at the same path as on the website. */
export default function Call() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!isCallId(id)) return <Redirect href="/" />;
  return <CallPage key={id} id={id} />;
}
