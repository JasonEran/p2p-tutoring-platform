'use client';

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";

type User = {
  id: string;
  name: string | null;
  role: string;
};

type Course = {
  id: string;
  title: string;
  code: string;
};

type Session = {
  id: string;
  studentId: string;
  tutorId: string;
  courseId: string;
  startTime: string;
  endTime: string;
  status: string;
  student?: User | null;
  tutor?: User | null;
  course?: Course | null;
};

const STATUS_OPTIONS = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

function SessionsPageInner() {
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionsPage, setCurrentSessionsPage] = useState(1);
  const [studentId, setStudentId] = useState("");
  const [tutorId, setTutorId] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<{
    startTime: string;
    endTime: string;
    status: string;
  }>({
    startTime: "",
    endTime: "",
    status: "PENDING",
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [usersRes, coursesRes, sessionsRes] = await Promise.all([
          fetch("/api/users"),
          fetch("/api/courses"),
          fetch("/api/sessions"),
        ]);

        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setUsers(usersData);
        } else {
          console.error("Failed to fetch users");
        }

        if (coursesRes.ok) {
          const coursesData = await coursesRes.json();
          setCourses(coursesData);
        } else {
          console.error("Failed to fetch courses");
        }

        if (sessionsRes.ok) {
          const sessionsData = await sessionsRes.json();
          setSessions(sessionsData);
        } else {
          console.error("Failed to fetch sessions");
        }
      } catch (error) {
        console.error("Failed to load sessions data", error);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    const presetTutorId = searchParams?.get("tutorId");
    const presetCourseId = searchParams?.get("courseId");
    if (presetTutorId) {
      setTutorId(presetTutorId);
    }
    if (presetCourseId) {
      setSelectedCourseId(presetCourseId);
    }
  }, [searchParams]);

  const students = useMemo(
    () => users.filter((user) => user.role === "STUDENT"),
    [users],
  );
  const tutors = useMemo(
    () => users.filter((user) => user.role === "TUTOR"),
    [users],
  );

  const refreshSessions = async () => {
    try {
      const res = await fetch("/api/sessions");
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
      } else {
        console.error("Failed to refresh sessions");
      }
    } catch (error) {
      console.error("Failed to refresh sessions", error);
    }
  };

  const SESSIONS_PER_PAGE = 10;
  const totalSessionPages = Math.max(
    1,
    Math.ceil(sessions.length / SESSIONS_PER_PAGE),
  );

  useEffect(() => {
    if (currentSessionsPage > totalSessionPages) {
      setCurrentSessionsPage(totalSessionPages);
    }
  }, [totalSessionPages, currentSessionsPage]);

  const paginatedSessions = useMemo(() => {
    const start = (currentSessionsPage - 1) * SESSIONS_PER_PAGE;
    return sessions.slice(start, start + SESSIONS_PER_PAGE);
  }, [sessions, currentSessionsPage]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          tutorId,
          courseId: selectedCourseId,
          startTime,
          endTime,
        }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to create session", errorBody);
        alert("Failed to create session.");
        return;
      }

      setStudentId("");
      setTutorId("");
      setSelectedCourseId("");
      setStartTime("");
      setEndTime("");
      await refreshSessions();
    } catch (error) {
      console.error("Failed to create session", error);
      alert("Failed to create session.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Invalid date";
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/sessions/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to delete session", errorBody);
        alert("Failed to delete session.");
        return;
      }

      setSessions((prev) => prev.filter((session) => session.id !== id));
    } catch (error) {
      console.error("Failed to delete session", error);
      alert("Failed to delete session.");
    }
  };

  const toDateTimeLocalValue = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleEditClick = (session: Session) => {
    setEditingId(session.id);
    setEditFormData({
      startTime: toDateTimeLocalValue(session.startTime),
      endTime: toDateTimeLocalValue(session.endTime),
      status: session.status ?? "PENDING",
    });
  };

  const handleCancelClick = () => {
    setEditingId(null);
    setEditFormData({ startTime: "", endTime: "", status: "PENDING" });
  };

  const handleEditFormChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setEditFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveClick = async (id: string) => {
    try {
      const res = await fetch(`/api/sessions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime: editFormData.startTime,
          endTime: editFormData.endTime,
          status: editFormData.status,
        }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to update session", errorBody);
        alert("Failed to update session.");
        return;
      }

      const updatedSession = await res.json();
      setSessions((prev) =>
        prev.map((session) =>
          session.id === id ? updatedSession : session,
        ),
      );
      handleCancelClick();
    } catch (error) {
      console.error("Failed to update session", error);
      alert("Failed to update session.");
    }
  };

  return (
    <div className="space-y-8 p-6">
      <section>
        <h2 className="text-xl font-semibold mb-4">Book a Session (Manual)</h2>
        <form onSubmit={handleSubmit} className="space-y-3 max-w-xl">
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          >
            <option value="" disabled>
              Select Student
            </option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name ?? "Unnamed Student"}
              </option>
            ))}
          </select>
          <select
            value={tutorId}
            onChange={(e) => setTutorId(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          >
            <option value="" disabled>
              Select Tutor
            </option>
            {tutors.map((tutor) => (
              <option key={tutor.id} value={tutor.id}>
                {tutor.name ?? "Unnamed Tutor"}
              </option>
            ))}
          </select>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          >
            <option value="" disabled>
              Select Course
            </option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code} - {course.title}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
          <input
            type="datetime-local"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-[var(--color-primary)] px-4 py-2 text-white transition hover:bg-[#111827] disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create Session"}
          </button>
        </form>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Scheduled Sessions</h2>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <button
              type="button"
              onClick={() =>
                setCurrentSessionsPage((prev) => Math.max(1, prev - 1))
              }
              disabled={currentSessionsPage === 1}
              className="rounded border border-gray-300 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Prev
            </button>
            <span>
              Page {currentSessionsPage} / {totalSessionPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setCurrentSessionsPage((prev) =>
                  Math.min(totalSessionPages, prev + 1),
                )
              }
              disabled={currentSessionsPage === totalSessionPages}
              className="rounded border border-gray-300 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Next
            </button>
          </div>
        </div>
        {sessions.length === 0 ? (
          <p>No sessions scheduled.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="border-b px-4 py-2 text-left">Student</th>
                  <th className="border-b px-4 py-2 text-left">Tutor</th>
                  <th className="border-b px-4 py-2 text-left">Course</th>
                  <th className="border-b px-4 py-2 text-left">Start Time</th>
                  <th className="border-b px-4 py-2 text-left">End Time</th>
                  <th className="border-b px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedSessions.map((session) => (
                  <tr key={session.id} className="hover:bg-gray-50">
                    <td className="border-b px-4 py-2">
                      {session.student?.name ?? "Unknown Student"}
                    </td>
                    <td className="border-b px-4 py-2">
                      {session.tutor?.name ?? "Unknown Tutor"}
                    </td>
                    <td className="border-b px-4 py-2">
                      {session.course?.title ?? "Unassigned"}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === session.id ? (
                        <input
                          type="datetime-local"
                          name="startTime"
                          value={editFormData.startTime}
                          onChange={handleEditFormChange}
                          className="w-full rounded border px-2 py-1"
                          required
                        />
                      ) : (
                        formatDateTime(session.startTime)
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === session.id ? (
                        <input
                          type="datetime-local"
                          name="endTime"
                          value={editFormData.endTime}
                          onChange={handleEditFormChange}
                          className="w-full rounded border px-2 py-1"
                          required
                        />
                      ) : (
                        formatDateTime(session.endTime)
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === session.id ? (
                        <div className="space-y-2">
                          <select
                            name="status"
                            value={editFormData.status}
                            onChange={handleEditFormChange}
                            className="w-full rounded border px-2 py-1"
                          >
                            {STATUS_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveClick(session.id)}
                              className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelClick}
                              className="rounded bg-gray-200 px-3 py-1 text-gray-800 hover:bg-gray-300"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{session.status}</span>
                          <button
                            type="button"
                            onClick={() => handleEditClick(session)}
                            className="rounded bg-gray-200 px-3 py-1 text-gray-800 hover:bg-gray-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(session.id)}
                            className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                          >
                            Cancel / Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function SessionsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading sessions...</div>}>
      <SessionsPageInner />
    </Suspense>
  );
}
