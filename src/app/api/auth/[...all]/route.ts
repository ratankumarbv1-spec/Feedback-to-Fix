import { getAuth } from "@/lib/auth";

// Better Auth handles everything under /api/auth, including Google's reply after sign-in.
const handler = (request: Request) => getAuth().handler(request);

export { handler as GET, handler as POST };
