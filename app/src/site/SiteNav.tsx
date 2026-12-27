import { Link } from "@astryxdesign/core/Link";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import { REPO_URL } from "../../../shared/app";
import { common } from "./common";

/** The site's links, on the main page's header and footer and on the start screen of a computer. */
export function SiteNav({
  label,
  children,
  xstyle,
}: {
  label: string;
  children?: ReactNode;
  xstyle?: stylex.StyleXStyles;
}) {
  return (
    <nav aria-label={label} {...stylex.props(xstyle)}>
      <Link href="/#features" type="inherit" xstyle={common.navLink}>
        Features
      </Link>
      <Link href="/#questions" type="inherit" xstyle={common.navLink}>
        Questions
      </Link>
      <Link href={REPO_URL} type="inherit" xstyle={common.navLink}>
        Code
      </Link>
      {children}
    </nav>
  );
}
