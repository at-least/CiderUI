import type { Example } from "./parts.ts";

export const exampleName = (example: Pick<Example, "part" | "id">): string => `${example.part}/${example.id}`;
