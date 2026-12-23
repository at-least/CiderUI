// What only a Mac reads, refused on another system before a lock, a simulator or a browser is asked for: what is read
// there and why, then the command to run on the Mac.
export function macRefusal(what: string, command: string, platform: NodeJS.Platform): string | undefined {
  return platform === "darwin" ? undefined : `${what}, and this is ${platform}: on the Mac, ${command}`;
}
