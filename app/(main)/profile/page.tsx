"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

import SkillsInput from "@/components/SkillsInput";
import EditableEducationList from "@/components/EditableEducationList";
import EditableExperienceList from "@/components/EditableExperienceList";
import Extracurriculars from "@/components/Extracurriculars";
import AcademicAchievements from "@/components/AcademicAchievements";

/* ---------- types ---------- */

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

  const [skills, setSkills] = useState<string[]>([]);
  const [educations, setEducations] = useState<Education[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [bio, setBio] = useState("");
  const [extracurriculars, setExtracurriculars] = useState("");
  const [academicAchievements, setAcademicAchievements] = useState("");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  /* ---------- load profile ---------- */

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
          <button className="btn-cta" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        )}
      </div>

      {/* content */}
      <div className={!editing ? "opacity-90 pointer-events-none" : ""}>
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

        {/* EXTRACURRICULARS */}
        <div className="p-4 bg-card dark:bg-transparent! rounded-xl">
          <Extracurriculars
            value={extracurriculars}
            onChange={setExtracurriculars}
          />
        </div>

        {/* ACADEMIC ACHIEVEMENTS */}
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
