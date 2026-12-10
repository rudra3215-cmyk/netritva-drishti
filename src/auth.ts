import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { ROLES, type Role } from "@/lib/auth/roles";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
  }
  interface User {
    role?: Role;
  }
}

const demoInput = z.object({ role: z.enum(ROLES) });

/**
 * Demo mode: a role picker signs you in as the seeded demo user for that role.
 * Production: email magic link (see docs/production-notes.md). The prototype
 * only wires the demo provider; nothing here needs a key.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET ?? "drishti-demo-secret-not-for-production",
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "demo",
      name: "Demo role picker",
      credentials: { role: { label: "Role", type: "text" } },
      async authorize(raw) {
        if (process.env.DEMO_MODE !== "true") return null;
        const parsed = demoInput.safeParse(raw);
        if (!parsed.success) return null;
        // Imported lazily so the edge middleware never pulls in Postgres.
        const { findDemoUser } = await import("@/lib/auth/demo-users");
        const u = await findDemoUser(parsed.data.role);
        if (!u) return null;
        return { id: u.id, name: u.name, email: u.email, role: u.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.uid as string;
      session.user.role = token.role as Role;
      return session;
    },
    authorized({ auth: s, request }) {
      const p = request.nextUrl.pathname;
      if (p.startsWith("/login") || p.startsWith("/api/auth")) return true;
      return !!s?.user;
    },
  },
});
