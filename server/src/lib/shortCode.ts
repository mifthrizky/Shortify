import { customAlphabet } from 'nanoid';

const BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const SHORT_CODE_LENGTH = 7;

const nanoidBase62 = customAlphabet(BASE62_ALPHABET, SHORT_CODE_LENGTH);

export function generateShortCode(): string {
  return nanoidBase62();
}
