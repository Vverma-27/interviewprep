"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

import UploadResume from "@/components/UploadResume"; // ⭐ NEW
import SkillsInput from "@/components/SkillsInput";
import EditableEducationList from "@/components/EditableEducationList";
import EditableExperienceList from "@/components/EditableExperienceList";
import Extracurriculars from "@/components/Extracurriculars";
import AcademicAchievements from "@/components/AcademicAchievements";

type Education = {
  id: string;
  degree: string;
  institution: string;
  year?: number;
  percentage?: string;
  notes?: string;
};

type Experience = {
  id: string;
  title: string;
  company?: string;
  duration?: string;
  description?: string;
  is_full_time?: boolean;
};

type ProfilesMisc = {
  skills: string[];
  bio: string;
  extracurriculars: string;
  academic_achievements: string;
};

export default function ProfilePage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  // ⭐ NEW: parsing state for blur animation
  const [isParsing, setIsParsing] = useState(false);

  const [skills, setSkills] = useState<string[]>([]);
  const [educations, setEducations] = useState<Education[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [bio, setBio] = useState("");
  const [extracurriculars, setExtracurriculars] = useState("");
  const [academicAchievements, setAcademicAchievements] = useState("");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user) return;

      const { data } = await supabase
        .from("profiles")
        .select(
          `
          profiles_misc (
            skills,
            bio,
            extracurriculars,
            academic_achievements
          ),
          education (
            id,
            degree,
            institution,
            year,
            percentage,
            notes
          ),
          experience (
            id,
            title,
            company,
            duration,
            description,
            is_full_time
          )
        `
        )
        .eq("id", auth.user.id)
        .single();

      if (!data) return;

      const misc = data.profiles_misc as unknown as ProfilesMisc | null;

      setSkills(misc?.skills ?? []);
      setBio(misc?.bio ?? "");
      setExtracurriculars(misc?.extracurriculars ?? "");
      setAcademicAchievements(misc?.academic_achievements ?? "");

      setEducations((data.education as Education[]) ?? []);
      setExperiences(
        (data.experience.map((e) => ({
          ...e,
          years: e.duration,
        })) as Experience[]) ?? []
      );

      setLoading(false);
    }

    loadProfile();
  }, [supabase]);

  /* 
  |--------------------------------------------------------------------------
  | ⭐ NEW: Resume Upload Parsing Logic
  |--------------------------------------------------------------------------
  */

  function handleParsedResume(p: any) {
    setIsParsing(true);

    // overwrite existing fields (same as onboarding)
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
          duration: ex.years,
          description: ex.description,
          is_full_time: ex.is_full_time ?? true,
        }))
      );
    }

    if (p.bio) setBio(p.bio);
    if (p.extracurriculars) setExtracurriculars(p.extracurriculars);
    if (p.academic_achievements)
      setAcademicAchievements(p.academic_achievements);

    // end blur after small delay
    setTimeout(() => setIsParsing(false), 300);
  }

  /* ---------- save ---------- */

  async function handleSave() {
    setSaving(true);
    setSaved(false);

    const payload = {
      skills,
      educations,
      experiences,
      extracurriculars,
      academicAchievements,
      bio,
    };

    const res = await fetch("/api/onboarding/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);

    if (res.ok) {
      setSaved(true);
      setEditing(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-muted">Loading profile…</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      {/* header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Your Profile</h1>
          <p className="text-sm text-muted dark:text-neutral-400">
            This information is used to personalise interview questions.
          </p>
        </div>

        {!editing ? (
          <button
            className="btn-outline dark:text-neutral-300!"
            onClick={() => setEditing(true)}
          >
            Edit profile
          </button>
        ) : (
          <div className="flex gap-3 items-center">
            <button
              className="btn-cta"
              style={{
                background: "#777",
              }}
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button className="btn-cta" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}
      </div>
      {editing ? (
        <>
          <div className="flex-col flex gap-1">
            <p className="text-xs font-bold text-muted dark:text-neutral-500">
              Upload Resume again to update information
            </p>
            <UploadResume
              onParsed={handleParsedResume}
              beforeUpload={() => setIsParsing(true)}
            />
          </div>
          <div className="flex items-center my-4 gap-4 transition-all duration-300">
            <div className="flex-1 h-px bg-neutral-300 dark:bg-neutral-700"></div>
            <span className="text-sm text-neutral-500">OR</span>
            <div className="flex-1 h-px bg-neutral-300 dark:bg-neutral-700"></div>
          </div>
        </>
      ) : null}

      {/* CONTENT (unchanged, only gets blurred during parsing) */}
      <div
        className={`
          transition-all duration-300 
          ${isParsing ? "blur-sm pointer-events-none opacity-50" : ""}
          ${!editing ? "opacity-90 pointer-events-none" : ""}
        `}
      >
        {/* BIO FIRST */}
        <div className="p-4 bg-card dark:bg-transparent! rounded-xl">
          <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300!">
            Short bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="input-base w-full h-28 mt-2 resize-none dark:bg-neutral-800!"
          />
        </div>

        {/* EXTRACurricular */}
        <div className="p-4 bg-card dark:bg-transparent! rounded-xl">
          <Extracurriculars
            value={extracurriculars}
            onChange={setExtracurriculars}
          />
        </div>

        {/* ACADEMIC ACH */}
        <div className="p-4 bg-card dark:bg-transparent! rounded-xl">
          <AcademicAchievements
            value={academicAchievements}
            onChange={setAcademicAchievements}
          />
        </div>

        {/* SKILLS */}
        <div className="p-4 bg-card dark:bg-transparent! rounded-xl">
          <SkillsInput value={skills} onChange={setSkills} />
        </div>

        {/* EDUCATION */}
        <div className="p-4 bg-card dark:bg-transparent! rounded-xl">
          <EditableEducationList value={educations} onChange={setEducations} />
        </div>

        {/* EXPERIENCE */}
        <div className="p-4 bg-card dark:bg-transparent! rounded-xl">
          <EditableExperienceList
            value={experiences}
            onChange={setExperiences}
          />
        </div>
      </div>

      {saved && (
        <div className="text-sm text-success-500">
          Profile updated successfully ✓
        </div>
      )}
    </div>
  );
}
