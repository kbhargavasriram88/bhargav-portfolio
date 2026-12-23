import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { CreativeClientProfile, ServiceMembership } from "@/models/creative/CreativeClient";
import { DevelopmentClient } from "@/models/onboarding/core";
import { enforceCreativeRateLimit } from "@/lib/creative/rate-limit";
import { compare, hash } from "bcryptjs";
import crypto from "crypto";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "admin@example.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing credentials");
        }

        await dbConnect();

        const userCount = await User.countDocuments();
        if (userCount === 0) {
          const hashedPassword = await hash("admin123", 10);
          await User.create({
            name: "Admin User",
            email: "admin@example.com",
            password: hashedPassword,
            role: "admin",
          });
        }

        const user = await User.findOne({ email: credentials.email, role: "admin" }).select("+password");

        if (!user) {
          throw new Error("Invalid credentials");
        }

        const isPasswordValid = await compare(credentials.password, user.password);

        if (!isPasswordValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
    CredentialsProvider({
      id: "creative-client",
      name: "Creative Client Credentials",
      credentials: {
        identifier: { label: "Client ID or Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const rawIdentifier = credentials?.identifier?.trim();
        const password = credentials?.password;
        if (!rawIdentifier || !password) {
          throw new Error("Invalid credentials");
        }

        await dbConnect();

        const idHash = crypto
          .createHash("sha256")
          .update(rawIdentifier.toLowerCase())
          .digest("hex")
          .slice(0, 32);
        const rate = await enforceCreativeRateLimit(idHash, "creative-login", 10, 15 * 60 * 1000);
        if (!rate.allowed) {
          throw new Error("Too many login attempts. Please try again later.");
        }

        const isClientId = /^VE-[A-Z0-9]{8}$/i.test(rawIdentifier);
        const profile = await CreativeClientProfile.findOne(
          isClientId
            ? { clientId: rawIdentifier.toUpperCase() }
            : { email: rawIdentifier.toLowerCase() }
        ).lean();

        if (!profile || profile.accountStatus !== "ACTIVE") {
          throw new Error("Invalid credentials");
        }

        const membership = await ServiceMembership.findOne({
          userId: profile.userId,
          serviceCategory: "CREATIVE",
          status: "ACTIVE",
        }).lean();

        if (!membership) {
          throw new Error("Invalid credentials");
        }

        const user = await User.findById(profile.userId).select("+password");
        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        const isPasswordValid = await compare(password, user.password);
        if (!isPasswordValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user._id.toString(),
          name: profile.fullName,
          email: profile.email,
          role: "creative_client",
          clientId: profile.clientId,
          sessionVersion: profile.sessionVersion ?? 1,
        };
      },
    }),
    CredentialsProvider({
      id: "dev-client",
      name: "Development Client Credentials",
      credentials: {
        identifier: { label: "Client ID or Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const rawIdentifier = credentials?.identifier?.trim();
        const password = credentials?.password;
        if (!rawIdentifier || !password) {
          throw new Error("Invalid credentials");
        }

        await dbConnect();

        const idHash = crypto
          .createHash("sha256")
          .update(rawIdentifier.toLowerCase())
          .digest("hex")
          .slice(0, 32);
        const rate = await enforceCreativeRateLimit(idHash, "dev-client-login", 10, 15 * 60 * 1000);
        if (!rate.allowed) {
          throw new Error("Too many login attempts. Please try again later.");
        }

        const isClientCode = /^DEV-[A-Z0-9]{8}$/i.test(rawIdentifier);
        const profile = await DevelopmentClient.findOne(
          isClientCode
            ? { clientCode: rawIdentifier.toUpperCase() }
            : { email: rawIdentifier.toLowerCase() }
        ).lean();

        if (!profile || profile.accountStatus !== "ACTIVE" || !profile.emailVerifiedAt) {
          throw new Error("Invalid credentials");
        }

        const membership = await ServiceMembership.findOne({
          userId: profile.userId,
          serviceCategory: "DEVELOPMENT",
          status: "ACTIVE",
        }).lean();

        if (!membership) {
          throw new Error("Invalid credentials");
        }

        const user = await User.findById(profile.userId).select("+password");
        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        const isPasswordValid = await compare(password, user.password);
        if (!isPasswordValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user._id.toString(),
          name: profile.fullName,
          email: profile.email,
          role: "development_client",
          clientId: profile.clientCode,
          devClientId: String(profile._id),
          sessionVersion: profile.sessionVersion ?? 1,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as {
          role?: string;
          clientId?: string;
          devClientId?: string;
          sessionVersion?: number;
        };
        token.role = u.role;
        token.id = user.id;
        if (u.clientId) token.clientId = u.clientId;
        if (u.devClientId) token.devClientId = u.devClientId;
        if (typeof u.sessionVersion === "number") token.sessionVersion = u.sessionVersion;
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        const su = session.user as unknown as {
          role?: unknown;
          id?: unknown;
          clientId?: unknown;
          devClientId?: unknown;
          sessionVersion?: unknown;
        };
        su.role = token.role;
        su.id = token.id;
        if (token.clientId) su.clientId = token.clientId;
        if (token.devClientId) su.devClientId = token.devClientId;
        if (typeof token.sessionVersion === "number") su.sessionVersion = token.sessionVersion;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET || "fallback_secret_for_dev",
};
