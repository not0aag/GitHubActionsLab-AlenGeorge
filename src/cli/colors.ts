const RESET = '\u001b[0m';
const CODES = {
  red: '\u001b[31m',
  green: '\u001b[32m',
  yellow: '\u001b[33m',
  blue: '\u001b[34m',
  magenta: '\u001b[35m',
  cyan: '\u001b[36m',
  gray: '\u001b[90m',
  bold: '\u001b[1m',
} as const;

export type ColorName = keyof typeof CODES;

export interface ColorOptions {
  enabled?: boolean;
  env?: NodeJS.ProcessEnv;
  isTTY?: boolean;
}

export function shouldUseColor(options: ColorOptions = {}): boolean {
  if (options.enabled === false) {
    return false;
  }
  const env = options.env ?? process.env;
  if (Object.prototype.hasOwnProperty.call(env, 'NO_COLOR')) {
    return false;
  }
  if (env.FORCE_COLOR && env.FORCE_COLOR !== '0') {
    return true;
  }
  if (options.enabled === true) {
    return true;
  }
  return options.isTTY ?? Boolean(process.stdout.isTTY);
}

export function colorize(
  text: string,
  color: ColorName,
  options: ColorOptions = {},
): string {
  if (!shouldUseColor(options)) {
    return text;
  }
  return `${CODES[color]}${text}${RESET}`;
}
