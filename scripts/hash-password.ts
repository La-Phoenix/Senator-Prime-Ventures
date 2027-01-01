import { hashPassword } from "../src/lib/password";
const pw = process.argv[2];
if (!pw || pw.length < 10) { console.error('Usage: npm run admin:hash -- "a password of 10+ characters"'); process.exit(1); }
const hash = hashPassword(pw);
// Next.js expands "$" in .env files, so it must be escaped there (not on Vercel).
console.log(`For .env:\nADMIN_PASSWORD_HASH=${hash.replaceAll("$", "\\$")}\n\nFor Vercel (value only):\n${hash}`);
