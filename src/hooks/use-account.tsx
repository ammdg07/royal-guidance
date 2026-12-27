import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { profileSchema } from "@/lib/profile-validation";

export interface Profile { full_name: string; national_id: string; mobile: string; theme: string }
const defaults: Profile = { full_name: "", national_id: "", mobile: "", theme: "dark" };
const AccountContext = createContext<{ user: User | null; loading: boolean; profile: Profile;
  saveProfile: (p: Profile) => Promise<void> }>({ user: null, loading: true, profile: defaults, saveProfile: async () => {} });

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(defaults);
  useEffect(() => {
    if (!document.getElementById("shl-arabic-font")) {
      const link = document.createElement("link");
      link.id = "shl-arabic-font";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    // The listener above is the single source of the signed-in user, so a slow check can never undo a fresh sign-in.
    supabase.auth.getSession().finally(() => setLoading(false));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let live = true;
    setProfile(defaults);
    if (user) supabase.from("profiles").select("full_name,national_id,mobile,theme").eq("id", user.id).maybeSingle()
      .then(({ data }) => { if (live && data) setProfile({ ...data, theme: "dark" }); });
    return () => { live = false; };
  }, [user?.id]);
  useEffect(() => {
    document.documentElement.classList.remove("light");
    document.documentElement.classList.add("dark");
  }, []);
  const saveProfile = async (p: Profile) => {
    if (!user) throw new Error("يجب تسجيل الدخول لحفظ الإعدادات.");
    const values = profileSchema.parse(p);
    const fixedProfile: Profile = { full_name: values.full_name ?? "", national_id: values.national_id ?? "", mobile: values.mobile ?? "", theme: "dark" };
    const { error } = await supabase.from("profiles").upsert({ id: user.id, ...fixedProfile });
    if (error) throw error;
    setProfile(fixedProfile);
  };
  return <AccountContext.Provider value={{ user, loading, profile, saveProfile }}>{children}</AccountContext.Provider>;
}
export const useAccount = () => useContext(AccountContext);