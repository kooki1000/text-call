import { Link } from "@tanstack/react-router";
import type { ComponentProps } from "react";

/** What Astryx draws its links with, so our own pages change without a reload. */
export function AppLink({ href, children, ...props }: ComponentProps<"a"> & { to?: string }) {
  // Astryx passes the address as `to` as well, which is for router links only.
  delete props.to;
  if (!href?.startsWith("/")) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  const [path, hash] = href.split("#");
  return (
    <Link to={path} hash={hash} {...props}>
      {children}
    </Link>
  );
}
