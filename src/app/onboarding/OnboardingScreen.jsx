"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useUser } from "@clerk/nextjs";
import { BarLoader } from "react-spinners";
import { useRouter } from "next/navigation";
import categories from "@/lib/courseCategory.json";

const COPY = {
  student: {
    title: "What do you want to learn?",
    hint: "Pick at least one. We'll show matching courses first.",
    next: "/all-courses",
  },
  teacher: {
    title: "What do you teach?",
    hint: "Pick at least one. You can change this later.",
    next: "/dashboard/teacher",
  },
};

const OnboardingScreen = () => {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [role, setRole] = useState(null); // step 1 → step 2 once set
  const [interests, setInterests] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const hasRole = !!user?.unsafeMetadata?.role;

  useEffect(() => {
    if (!isLoaded) return;
    if (!user) router.replace("/?sign-in=true");
    else if (hasRole && !saving) router.replace("/");
  }, [isLoaded, user, hasRole, saving, router]);

  const toggle = (label) =>
    setInterests((list) =>
      list.includes(label) ? list.filter((l) => l !== label) : [...list, label]
    );

  // Role is saved only at the end, so a user who leaves halfway is brought back here.
  const finish = async () => {
    if (!user || saving || interests.length === 0) return;
    setSaving(true);
    setError("");
    try {
      await user.update({
        unsafeMetadata: { ...user.unsafeMetadata, role, interests },
      });
      router.replace(COPY[role].next);
    } catch (err) {
      console.error("Error saving onboarding", err);
      setError("Could not save your choices. Please try again.");
      setSaving(false);
    }
  };

  if (!isLoaded || !user || (hasRole && !saving)) {
    return <BarLoader width={"100%"} color="#ED626A" />;
  }

  return (
    <div className="fixed inset-0 bg-secondary z-[10000] overflow-y-auto">
      <div className="container mx-auto p-4 sm:p-0 min-h-full flex flex-col items-center justify-center py-10">
        <p className="text-gray-300 text-sm mb-4">Step {role ? 2 : 1} of 2</p>

        {!role ? (
          <>
            <h2 className="font-black text-6xl sm:text-8xl text-white">I am a..</h2>
            <p className="sm:text-md text-gray-300 text-center">
              Choose how you&apos;ll use Learnica
            </p>
            <div className="mt-14 grid sm:grid-cols-2 gap-4 w-full md:px-40">
              <Button onClick={() => setRole("student")} className="h-32 text-2xl">
                Student
              </Button>
              <Button
                onClick={() => setRole("teacher")}
                variant="destructive"
                className="h-32 text-2xl">
                Teacher
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 className="font-black text-4xl sm:text-6xl text-white text-center">
              {COPY[role].title}
            </h2>
            <p className="sm:text-md text-gray-300 text-center mt-2">{COPY[role].hint}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3 max-w-3xl">
              {categories.map(({ id, label }) => {
                const on = interests.includes(label);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(label)}
                    className={`px-4 py-2 rounded-full border-2 font-semibold transition-colors ${
                      on
                        ? "bg-white text-secondary border-white"
                        : "text-white border-white/40 hover:border-white"
                    }`}>
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="mt-10 flex gap-4">
              <Button
                variant="outline"
                onClick={() => {
                  setRole(null);
                  setInterests([]);
                }}
                disabled={saving}>
                Back
              </Button>
              <Button
                onClick={finish}
                disabled={saving || interests.length === 0}
                variant="destructive">
                {saving ? "Saving..." : "Finish"}
              </Button>
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="mt-6 text-white font-medium">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};

export default OnboardingScreen;
