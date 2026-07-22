export const FINGER_MAP: Record<string, string[]> = {
  'left-pinky': ['q', 'a', 'z', '`', '1'],
  'left-ring': ['w', 's', 'x', '2'],
  'left-middle': ['e', 'd', 'c', '3'],
  'left-index': ['r', 't', 'f', 'g', 'v', 'b', '4', '5'],
  'right-index': ['y', 'h', 'u', 'j', 'n', 'm', '6', '7'],
  'right-middle': ['i', 'k', '8'],
  'right-ring': ['o', 'l', '9'],
  'right-pinky': ['p', "'", '/', '[', ']', '-', '=', '0'],
};

export const FINGER_NAMES = Object.keys(FINGER_MAP);

const charToFinger = new Map<string, string>();
for (const [finger, chars] of Object.entries(FINGER_MAP)) {
  for (const ch of chars) {
    charToFinger.set(ch, finger);
  }
}

export function getFinger(char: string): string {
  return charToFinger.get(char.toLowerCase()) ?? 'unknown';
}
