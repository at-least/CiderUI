export const environment = {
  firefox: "CIDERUI_FIREFOX",
  runDir: "CIDERUI_RUN_DIR",
  pictures: "CIDERUI_PICTURES",
  picturesOut: "CIDERUI_PICTURES_OUT",
} as const;

// decision 69
export function switchOn(name: string, value: string | undefined, when: string): boolean {
  if (value === undefined || value === "") {
    return false;
  }
  if (value === "1") {
    return true;
  }
  throw new Error(`${name}=${value} is refused: set it to 1 ${when}, or leave it empty`);
}
