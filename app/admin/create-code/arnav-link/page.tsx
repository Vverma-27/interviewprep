"use client";
import React, { useState } from "react";

const Page = () => {
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/code/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + password,
        },
        body: JSON.stringify({ code: inviteCode }),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Something went wrong");
      } else {
        setSuccess("Invite code created successfully!");
        setInviteCode("");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 p-2 justify-start items-start"
    >
      <input
        type="password"
        placeholder="Password"
        required
        value={password}
        className="border border-black p-1"
        onChange={(e) => setPassword(e.target.value)}
      />

      <input
        type="text"
        placeholder="Invite Code"
        required
        value={inviteCode}
        className="border border-black p-1"
        onChange={(e) => setInviteCode(e.target.value)}
      />

      <button
        type="submit"
        disabled={loading}
        className="border border-black px-3 py-1"
      >
        {loading ? "Submitting..." : "Submit"}
      </button>

      {error && <div className="text-red-600 text-sm mt-2">{error}</div>}

      {success && <div className="text-green-600 text-sm mt-2">{success}</div>}
    </form>
  );
};

export default Page;
