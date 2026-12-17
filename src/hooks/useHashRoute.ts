import { UNITS, OTHER_PAGES, SKILLS } from "../data/siteText.ts";

export type Route =
  | { page: "home" }
  | { page: "other"; slug: string }
  | { page: "unit"; unit: number; skill: string }
  | { page: "exercises"; unit: number; skill: string }
  | { page: "notFound" };

export function parseRoute(hash: string): Route {
  let path = hash;
  if (path.startsWith("#")) path = path.slice(1);
  if (path.startsWith("/")) path = path.slice(1);

  const segments = path.split("/").filter((s) => s !== "");

  if (segments.length === 0) return { page: "home" };

  const first = segments[0];

  const otherMatch = OTHER_PAGES.find((p) => p.slug === first);
  if (otherMatch && segments.length === 1) {
    return { page: "other", slug: otherMatch.slug };
  }

  const unitMatch = UNITS.find((u) => u.slug === first);
  if (!unitMatch) return { page: "notFound" };

  const unitNumber = Number(first.replace("unit-", ""));

  if (segments.length === 1) {
    return { page: "unit", unit: unitNumber, skill: "vocabulary" };
  }

  const skill = segments[1];
  const skillMatch = SKILLS.find((s) => s.slug === skill);
  if (!skillMatch) return { page: "notFound" };

  if (segments.length === 2) {
    return { page: "unit", unit: unitNumber, skill };
  }

  if (segments.length === 3 && segments[2] === "exercises") {
    return { page: "exercises", unit: unitNumber, skill };
  }

  return { page: "notFound" };
}

export default function useHashRoute(): Route {
  const [route, setRoute] = React.useState<Route>(() => parseRoute(window.location.hash));

  React.useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route;
}

import React from "react";
