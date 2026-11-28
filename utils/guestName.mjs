/**
 * Generates random usernames for guest posts.
 */
import { randomInt } from "node:crypto";

/**
 * Returns a random guest name: a word from the list + 3 digits, for example "unicorn123".
 * Two guests can get the same name. That's fine, since guest posts can never be changed.
 * @returns the guest name
 */
export const generateGuestName = () => {
  const words = ["unicorn", "dragon", "phoenix", "eagle", "tiger"];
  const randomWord = words[randomInt(words.length)];
  const randomNumber = String(randomInt(1000)).padStart(3, "0"); // Generates a number between 0 and 999 and pads it to 3 digits
  return `${randomWord}${randomNumber}`;
};
