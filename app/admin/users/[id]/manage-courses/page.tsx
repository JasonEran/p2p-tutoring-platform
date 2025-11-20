'use client';

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type University = {
  id: string;
  name: string;
};

type Course = {
  id: string;
  code: string;
  title: string;
  university?: University | null;
};

type Tutor = {
  id: string;
  name: string | null;
  email: string;
};

export default function ManageTutorCoursesPage() {
  const params = useParams<{ id: string }>();
  const tutorId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [tutor, setTutor] = useState<Tutor | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tutorId) {
      setError("Missing tutor id.");
      setLoading(false);
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [tutorRes, coursesRes, assignedRes] = await Promise.all([
          fetch(`/api/users/${tutorId}`),
          fetch("/api/courses"),
          fetch(`/api/tutors/${tutorId}/courses`),
        ]);

        if (!tutorRes.ok) throw new Error("Failed to load tutor.");
        if (!coursesRes.ok) throw new Error("Failed to load courses.");
        if (!assignedRes.ok) throw new Error("Failed to load assignments.");

        const tutorData: Tutor = await tutorRes.json();
        const coursesData: Course[] = await coursesRes.json();
        const assignedCourses: Course[] = await assignedRes.json();

        setTutor(tutorData);
        setCourses(coursesData);

        const selection: Record<string, boolean> = {};
        assignedCourses.forEach((course) => {
          selection[course.id] = true;
        });
        setSelectedCourses(selection);
      } catch (err) {
        console.error("Failed to load tutor courses data", err);
        setError("Failed to load tutor courses data.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [tutorId]);

  const checkedCount = useMemo(
    () => Object.values(selectedCourses).filter(Boolean).length,
    [selectedCourses],
  );

  const toggleCourse = (courseId: string) => {
    setSelectedCourses((prev) => ({
      ...prev,
      [courseId]: !prev[courseId],
    }));
  };

  const handleSave = async () => {
    if (!tutorId) return;

    const courseIds = Object.entries(selectedCourses)
      .filter(([, checked]) => checked)
      .map(([courseId]) => courseId);

    setSaving(true);
    try {
      const res = await fetch(`/api/tutors/${tutorId}/courses`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseIds }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to update tutor courses", errorBody);
        alert("Failed to save changes.");
        return;
      }

      const updatedTutor = await res.json();
      const nextSelection: Record<string, boolean> = {};
      updatedTutor.teachableCourses?.forEach((course: Course) => {
        nextSelection[course.id] = true;
      });
      setSelectedCourses(nextSelection);
    } catch (err) {
      console.error("Failed to save tutor courses", err);
      alert("Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  if (!tutorId) {
    return <div className="p-6 text-red-600">Tutor id is missing.</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <h2 className="text-2xl font-semibold">
        Manage Courses for {tutor?.name ?? "Tutor"}
      </h2>

      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            {checkedCount} course{checkedCount === 1 ? "" : "s"} selected
          </p>
          {courses.length === 0 ? (
            <p>No courses available.</p>
          ) : (
            <div className="space-y-2 rounded border p-4">
              {courses.map((course) => (
                <label
                  key={course.id}
                  className="flex items-center gap-3 border-b pb-2 last:border-b-0 last:pb-0"
                >
                  <input
                    type="checkbox"
                    checked={!!selectedCourses[course.id]}
                    onChange={() => toggleCourse(course.id)}
                  />
                  <div>
                    <p className="font-medium">
                      {course.code} - {course.title}
                    </p>
                    <p className="text-sm text-gray-500">
                      {course.university?.name ?? "N/A"}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded bg-[var(--color-primary)] px-4 py-2 text-white transition hover:bg-[#111827] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </>
      )}
    </div>
  );
}
