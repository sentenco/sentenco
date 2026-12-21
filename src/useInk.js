import { useEffect, useReducer, useState } from "react";
import { createInk } from "./inkEngine.js";

// ink: the dark pen color of the board. look: how its word stamps look. accent: the color of chosen menu rows.
export function useInk({ ink, look, badges, accent }) {
  const [, force] = useReducer((x) => x + 1, 0);
  const [api] = useState(() => createInk({ ink, look, onChange: force }));
  useEffect(() => api.mount(), [api]);
  return { api, s: api.snap(), badges: badges || [], accent: accent || "#1B2A4A" };
}
