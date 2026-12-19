import { connection } from "next/server";

/** Development only (FE-R7): an error on the server, which arrives with a digest. */
export default async function ServerThrowPage(): Promise<never> {
  await connection();
  throw new Error("Thrown by /dev/throw/server");
}
