"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updatePassword,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "@/lib/firebase";
import type { UserProfile } from "@/lib/types";

type AuthCtx = {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseConfigured) { setLoading(false); return; }
    return onAuthStateChanged(auth(), async u => {
      setUser(u);
      if (!u) { setProfile(null); setIsAdmin(false); setLoading(false); return; }
      const [p, a] = await Promise.all([
        getDoc(doc(db(), "users", u.uid)),
        getDoc(doc(db(), "admins", u.uid)),
      ]);
      setProfile(p.exists() ? p.data() as UserProfile : null);
      setIsAdmin(a.exists());
      setLoading(false);
    });
  }, []);

  const value: AuthCtx = {
    user, profile, isAdmin, loading,
    login: (email, password) => signInWithEmailAndPassword(auth(), email, password).then(() => undefined),
    signup: async (email, password) => {
      const cred = await createUserWithEmailAndPassword(auth(), email, password);
      const profileData = {
        uid: cred.user.uid,
        email,
        name: "",
        phone: "",
        wilaya: "",
        address: "",
        createdAt: Date.now(),
      };
      await setDoc(doc(db(), "users", cred.user.uid), profileData);
      setProfile(profileData as UserProfile);
    },
    logout: async () => {
      await signOut(auth());
      router.push("/");
    },
    changePassword: async (currentPassword, newPassword) => {
      const current = auth().currentUser;
      if (!current || !current.email) throw new Error("not-signed-in");
      const credential = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, credential);
      await updatePassword(current, newPassword);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
