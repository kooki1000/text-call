import { useEffect } from "react";
import { CallScreen } from "./call/CallScreen";
import { useMyLine, useTheirLine } from "./call/useLines";
import { useViewport } from "./lib/useViewport";
import { sendLine, socket } from "./socket";

export function App() {
  useViewport();
  const theirs = useTheirLine();
  const mine = useMyLine(sendLine);
  const { receive } = theirs;
  const { resend } = mine;

  useEffect(() => {
    socket.on("line", receive);
    socket.on("connect", resend);
    return () => {
      socket.off("line", receive);
      socket.off("connect", resend);
    };
  }, [receive, resend]);

  return <CallScreen friend={{ name: "Friend", line: theirs.line, typing: theirs.typing }} mine={mine} />;
}
