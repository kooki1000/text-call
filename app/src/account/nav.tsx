import { Link } from "@astryxdesign/core/Link";
import * as stylex from "@stylexjs/stylex";
import { common } from "../site/common";

/** The links at the top right of a computer, once signed in. */
export function AccountNav({ current }: { current: "friends" | "account" }) {
  const link = (page: typeof current, href: string, label: string) => (
    <Link
      href={href}
      type="inherit"
      aria-current={current === page ? "page" : undefined}
      xstyle={[common.navLink, current === page && styles.current]}
    >
      {label}
    </Link>
  );
  return (
    <>
      {link("friends", "/call", "Friends")}
      {link("account", "/account", "Account")}
    </>
  );
}

const styles = stylex.create({
  current: {
    textDecorationLine: "underline",
  },
});
