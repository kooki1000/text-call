import { createFileRoute, redirect } from "@tanstack/react-router";
import { callId } from "../route";
import { CallPage } from "../screens/CallPage";

export const Route = createFileRoute("/_app/c/$id")({
  beforeLoad: ({ params }) => {
    if (!callId(`/c/${params.id}`)) throw redirect({ to: "/call", replace: true });
  },
  component: CallRoute,
});

function CallRoute() {
  const { id } = Route.useParams();
  return <CallPage key={id} id={id} />;
}
