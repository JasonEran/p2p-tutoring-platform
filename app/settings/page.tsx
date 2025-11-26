'use client';

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type Profile = {
  id: string;
  name: string | null;
  bio: string | null;
  hourlyRate: string | number | null;
  role: "STUDENT" | "TUTOR" | string;
  transcriptUrl?: string | null;
  isVerified?: boolean;
};

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [transcriptUrl, setTranscriptUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(
            typeof data?.error === "string" ? data.error : "Failed to load profile.",
          );
        }
        const data = (await response.json()) as Profile;
        setProfile(data);
        setName(data.name ?? "");
        setBio(data.bio ?? "");
        setHourlyRate(
          data.hourlyRate !== null && data.hourlyRate !== undefined
            ? String(data.hourlyRate)
            : "",
        );
        setTranscriptUrl(data.transcriptUrl ?? "");
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          bio,
          hourlyRate: hourlyRate ? Number(hourlyRate) : null,
          transcriptUrl: transcriptUrl || null,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to update profile.",
        );
      }

      const updated = (await response.json()) as Profile;
      setProfile(updated);
      setSuccess("Profile updated");

      const destination =
        updated.role === "ADMIN"
          ? "/admin"
          : updated.role === "TUTOR"
            ? "/dashboard/teaching"
            : "/dashboard";

      setTimeout(() => {
        router.push(destination);
        router.refresh();
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  const persistTranscriptUrl = async (url: string) => {
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcriptUrl: url }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to save transcript.",
        );
      }
      const updatedProfile = (await response.json()) as Profile;
      setProfile(updatedProfile);
      setSuccess("Transcript uploaded. Awaiting review.");
    } catch (persistError) {
      setError(
        persistError instanceof Error
          ? persistError.message
          : "Failed to save transcript.",
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
        <div className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-8 shadow">
          Loading account settings...
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-8 shadow text-red-700">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
      <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-gray-200 bg-white p-8 shadow">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">
            Account Settings
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Update how students see you on the platform.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Bio
            </label>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              rows={4}
              placeholder="Tell students about your teaching style..."
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
          </div>

          {profile?.role === "TUTOR" ? (
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Hourly Rate ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={hourlyRate}
                onChange={(event) => setHourlyRate(event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              />
            </div>
          ) : null}

        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : null}
        {success ? (
          <p className="text-sm text-green-600">{success}</p>
        ) : null}

        {profile?.role === "TUTOR" ? (
          <section className="space-y-4 rounded-2xl border border-gray-200 bg-gray-50 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-400">
                  Academic Verification
                </p>
                <p className="text-sm text-gray-600">
                  Upload a transcript or certification so admins can verify you.
                </p>
              </div>
              {profile?.isVerified ? (
                <span className="rounded-full bg-green-100 px-4 py-1 text-sm font-semibold text-green-700">
                  ✅ Verified Tutor
                </span>
              ) : profile?.transcriptUrl ? (
                <span className="rounded-full bg-yellow-100 px-4 py-1 text-sm font-semibold text-yellow-700">
                  ⏳ Pending Review
                </span>
              ) : null}
            </div>

            {profile?.transcriptUrl ? (
              <div className="rounded-2xl border border-gray-100 bg-white p-4 text-sm text-gray-600">
                <p>
                  Uploaded File:{" "}
                  <a
                    href={profile.transcriptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--color-primary)] hover:underline"
                  >
                    View Transcript
                  </a>
                </p>
                {!profile?.isVerified ? (
                  <p className="text-xs text-gray-500">
                    Our team will review your submission soon.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-dashed border-gray-300 bg-white p-4">
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    setError(null);
                    try {
                      const formData = new FormData();
                      formData.append("file", file);
                      formData.append("folder", "transcripts");
                      const response = await fetch("/api/upload", {
                        method: "POST",
                        body: formData,
                      });
                      if (!response.ok) {
                        const data = await response.json().catch(() => ({}));
                        throw new Error(
                          typeof data?.error === "string"
                            ? data.error
                            : "Failed to upload file.",
                        );
                      }
                      const data = await response.json();
                      const uploadedUrl =
                        typeof data?.url === "string" ? data.url : "";
                      if (!uploadedUrl) {
                        throw new Error("Upload did not return a URL.");
                      }
                      setTranscriptUrl(uploadedUrl);
                      await persistTranscriptUrl(uploadedUrl);
                    } catch (uploadError) {
                      setError(
                        uploadError instanceof Error
                          ? uploadError.message
                          : "Failed to upload transcript.",
                      );
                    } finally {
                      setUploading(false);
                    }
                  }}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  disabled={uploading}
                />
                <p className="text-xs text-gray-500">
                  Supported format: PDF. Max size 5MB.
                </p>
              </div>
            )}
          </section>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white shadow hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
        </form>
      </div>
    </div>
  );
}
