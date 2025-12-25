"use client";

import React, { useEffect, useState } from "react";
import UploadResume from "@/components/UploadResume";
import SkillsInput from "@/components/SkillsInput";
import EditableEducationList from "@/components/EditableEducationList";
import EditableExperienceList from "@/components/EditableExperienceList";
import Extracurriculars from "@/components/Extracurriculars";
import AcademicAchievements from "@/components/AcademicAchievements";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function OnboardingPage() {
  const supabase = createClient();
  const router = useRouter();

  const [showManual, setShowManual] = useState(false);
  const [resumeUploaded, setResumeUploaded] = useState(false);

  // NEW: resume parsing state
  const [isParsing, setIsParsing] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/auth/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.onboarding_completed) {
        router.replace("/dashboard");
      }
    }

    async function loadOnboardingData() {
      const res = await fetch("/api/onboarding/get");
      if (!res.ok) return;

      const { misc, education, experience } = await res.json();

      if (misc) {
        if (misc.skills) setSkills(misc.skills);
        if (misc.bio) setBio(misc.bio);
        if (misc.extracurriculars) setExtracurriculars(misc.extracurriculars);
        if (misc.academic_achievements)
          setAcademicAchievements(misc.academic_achievements);
      }

      if (education) {
        setEducations(
          education.map((e: any) => ({
            id: e.id,
            degree: e.degree,
            percentage: e.percentage,
            year: e.year,
            institution: e.institution,
          }))
        );
      }

      if (experience) {
        setExperiences(
          experience.map((e: any) => ({
            id: e.id,
            title: e.title,
            company: e.company,
            years: e.duration,
            description: e.description,
            is_full_time: e.is_full_time,
          }))
        );
      }
    }

    checkAuth();
    loadOnboardingData();
  }, []);

  const [skills, setSkills] = useState<string[]>([]);
  const [educations, setEducations] = useState<any[]>([]);
  const [experiences, setExperiences] = useState<any[]>([]);
  const [bio, setBio] = useState("");
  const [extracurriculars, setExtracurriculars] = useState("");
  const [academicAchievements, setAcademicAchievements] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function handleParsed(p: any) {
    // start blur/disabled state
    setIsParsing(true);

    setResumeUploaded(true);
    setShowManual(true);
    if (p.skills) setSkills(p.skills);

    if (p.education) {
      setEducations(
        p.education.map((e: any, i: number) => ({
          id: String(i + 1),
          degree: e.degree,
          institution: e.institution,
          percentage: e.percentage || "",
          year: e.year,
        }))
      );
    }

    if (p.experience) {
      setExperiences(
        p.experience.map((ex: any, i: number) => ({
          id: String(i + 1),
          title: ex.title,
          company: ex.company,
          years: ex.years,
          description: ex.description,
          is_full_time: ex.is_full_time ?? true,
        }))
      );
    }

    if (p.bio) setBio(p.bio);
    if (p.extracurriculars) setExtracurriculars(p.extracurriculars);
    if (p.academic_achievements)
      setAcademicAchievements(p.academic_achievements);

    // FINISH parsing (blur removed)
    setTimeout(() => setIsParsing(false), 300);
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaved(false);

    const payload = {
      skills,
      educations,
      experiences,
      extracurriculars,
      academicAchievements,
      bio,
    };
    try {
      const res = await fetch("/api/onboarding/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Failed to save onboarding data");
      } else {
        router.push("/dashboard");
      }

      setSaved(true);
    } catch (err: any) {
      console.error("Save error:", err);
      setSaveError(err?.message ?? "Unexpected error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-6 py-6">
      <h1 className="h1 mb-2">Set up your profile</h1>
      <p className="muted mb-6 dark:text-neutral-400!">
        Upload your resume or fill details manually.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT SECTION */}
        <div className="col-span-2 space-y-3">
          <UploadResume
            onParsed={handleParsed}
            beforeUpload={() => setIsParsing(true)}
          />

          {/* OR divider */}
          {!resumeUploaded && !showManual && (
            <div className="flex items-center my-4 gap-4 transition-all duration-300">
              <div className="flex-1 h-px bg-neutral-300 dark:bg-neutral-700"></div>
              <span className="text-sm text-neutral-500">OR</span>
              <div className="flex-1 h-px bg-neutral-300 dark:bg-neutral-700"></div>
            </div>
          )}

          {/* Fill manually button */}
          {!resumeUploaded && !showManual && (
            <div className="w-full flex items-center justify-center">
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="btn-outline w-fit transition-all duration-300 dark:text-neutral-300!"
              >
                Fill Details Manually
              </button>
            </div>
          )}

          {/* MANUAL SECTION WITH ANIMATION & BLUR */}
          <div
            className={`
              transition-all duration-500 
              overflow-hidden 
              ${showManual ? "max-h-[9999px] opacity-100" : "max-h-0 opacity-0"}
              ${isParsing ? "blur-sm pointer-events-none opacity-50" : ""}
            `}
          >
            {showManual && (
              <div className="space-y-4 mt-4">
                <div className="bg-card rounded-xl dark:bg-transparent!">
                  <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300!">
                    Short bio
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="input-base w-full h-28 mt-2 resize-none dark:bg-neutral-800!"
                    placeholder="Write a short 100–150 word bio for interviewers"
                  />
                </div>

                <Extracurriculars
                  value={extracurriculars}
                  onChange={setExtracurriculars}
                />

                <AcademicAchievements
                  value={academicAchievements}
                  onChange={setAcademicAchievements}
                />

                <div className="p-4 bg-card rounded-xl">
                  <SkillsInput value={skills} onChange={setSkills} />
                </div>

                <div className="p-4 bg-card rounded-xl">
                  <EditableEducationList
                    value={educations}
                    onChange={setEducations}
                  />
                </div>

                <div className="p-4 bg-card rounded-xl">
                  <EditableExperienceList
                    value={experiences}
                    onChange={setExperiences}
                  />
                </div>

                <div className="flex gap-3 items-center">
                  <button
                    className="btn-cta"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? "Saving…" : "Save & Continue"}
                  </button>

                  {saved && (
                    <div className="text-sm text-success-500">Saved ✓</div>
                  )}
                  {saveError && (
                    <div className="text-sm text-danger-500">{saveError}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PREVIEW */}
        <aside className="col-span-1 space-y-4">
          <div className="p-4 bg-card rounded-xl">
            <h3 className="h2">Tips</h3>
            <ul className="mt-2 text-sm text-muted ml-4 list-disc dark:text-neutral-400">
              <li>Use a clean PDF for best parsing results.</li>
              <li>Add 4–6 relevant skills.</li>
              <li>Keep your bio crisp and professional.</li>
              <li>Mention internships in extra-curriculars.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
