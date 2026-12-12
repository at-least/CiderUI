import { refuseStale } from "./built.ts";
import { environment } from "./environment.ts";

export default function setup(): void {
  // npm run pictures reads each side's dist/ from git, none of the tree's
  if (process.env[environment.pictures] === undefined) {
    refuseStale();
  }
}
