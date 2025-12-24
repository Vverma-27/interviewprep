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

  useEffect(() => {
    async function checkAuth() {
      // Get client-side session
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        // No session → send to login
        router.replace("/auth/login");
        return;
      }

      // OPTIONAL: check if onboarding already completed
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
  const [parsed, setParsed] = useState<any>(null);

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
    setParsed(p);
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
          // some parsed resumes may not mark full-time; default true
          is_full_time: ex.is_full_time ?? true,
        }))
      );
    }

    if (p.bio) setBio(p.bio);
    if (p.extracurriculars) setExtracurriculars(p.extracurriculars);
    if (p.academic_achievements)
      setAcademicAchievements(p.academic_achievements);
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
      // Replace this route with your actual server-side route that upserts to Supabase.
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
          <UploadResume onParsed={handleParsed} />

          <div className="mt-4 bg-card rounded-xl dark:bg-transparent!">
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
            <button className="btn-cta" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save & Continue"}
            </button>

            {saved && <div className="text-sm text-success-500">Saved ✓</div>}
            {saveError && (
              <div className="text-sm text-danger-500">{saveError}</div>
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
