import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import { hashPasscode, PASSCODE_MIN_LENGTH } from "../src/lib/admin/session";

/**
 * Prints the two admin environment variables (docs/adr/0003-admin-sign-in.md).
 *
 *   pnpm admin:passcode
 *
 * Asks for the team passcode without showing it, then prints:
 *   ADMIN_PASSCODE_HASH   a salted scrypt hash of the passcode (never the passcode itself)
 *   ADMIN_SESSION_SECRET  a new random secret that signs the sign-in cookie
 *
 * Put both in .env (local) and in the host's environment settings. Never
 * commit them or paste them in chat. Changing either one signs everyone out.
 */

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const mutable = rl as unknown as { _writeToOutput: (text: string) => void };
    let asked = false;
    mutable._writeToOutput = (text: string) => {
      // Show the question once, then nothing for the typed characters.
      if (!asked) {
        process.stdout.write(text);
        asked = true;
      } else if (text.includes("\n")) {
        process.stdout.write("\n");
      }
    };
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const passcode = await askHidden(`Team passcode (at least ${PASSCODE_MIN_LENGTH} characters): `);
  if (passcode.length < PASSCODE_MIN_LENGTH) {
    console.error(`Too short: use at least ${PASSCODE_MIN_LENGTH} characters (a few random words works well).`);
    process.exitCode = 1;
    return;
  }
  const again = await askHidden("Type it again: ");
  if (again !== passcode) {
    console.error("The two didn't match. Nothing was printed.");
    process.exitCode = 1;
    return;
  }

  console.log("\nAdd these to .env and to the host's environment settings (keep them out of git):\n");
  console.log(`ADMIN_PASSCODE_HASH="${hashPasscode(passcode)}"`);
  console.log(`ADMIN_SESSION_SECRET="${randomBytes(32).toString("base64url")}"`);
  console.log("\nShare the passcode itself privately (for example in a password manager), never these lines.");
}

void main();
