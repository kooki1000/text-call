import { createFileRoute } from "@tanstack/react-router";
import { MainPage } from "../site/MainPage";

const title = "Ringtype: a phone call, made of typing";
const description =
  "Ring a friend from your browser and watch each other type, letter by letter. No account needed, nothing to install.";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title }, { name: "description", content: description }] }),
  component: MainPage,
});
