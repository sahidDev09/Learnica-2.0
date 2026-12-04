"use client";
import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { usePathname, useRouter } from "next/navigation";

// Any signed-in user without a role is sent to onboarding, from every page (dashboard included).
// Also saves the user to MongoDB on sign-in and again when their role is set.
const OnboardingGuard = () => {
  const { user, isLoaded } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const role = user?.unsafeMetadata?.role;

  useEffect(() => {
    if (isLoaded && user && !role && pathname !== "/onboarding") {
      router.replace("/onboarding");
    }
  }, [isLoaded, user, role, pathname, router]);

  useEffect(() => {
    if (!user?.id) return;
    fetch("/api/users/sync", { method: "POST" }).catch((err) =>
      console.error("User sync failed", err)
    );
  }, [user?.id, role]);

  return null;
};

export default OnboardingGuard;
