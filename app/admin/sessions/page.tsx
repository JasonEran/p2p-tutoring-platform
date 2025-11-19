'use client';

import { FormEvent, useEffect, useMemo, useState } from "react";

type User = {
  id: string;
  name: string | null;
  role: string;
};

type Session = {
  id: string;
  studentId: string;
  tutorId: string;
  startTime: string;
  endTime: string;
  status: string;
  student?: User | null;
  tutor?: User | null;
};

export default function SessionsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [studentId, setStudentId] = useState("");
  const [tutorId, setTutorId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [usersRes, sessionsRes] = await Promise.all([
          fetch("/api/users"),
          fetch("/api/sessions"),
        ]);

        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setUsers(usersData);
        } else {
          console.error("Failed to fetch users");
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, tutorId, startTime, endTime }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to create session", errorBody);
        alert("Failed to create session.");
        return;
      }

      setStudentId("");
      setTutorId("");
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
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create Session"}
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Scheduled Sessions</h2>
        {sessions.length === 0 ? (
          <p>No sessions scheduled.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="border-b px-4 py-2 text-left">Student</th>
                  <th className="border-b px-4 py-2 text-left">Tutor</th>
                  <th className="border-b px-4 py-2 text-left">Start Time</th>
                  <th className="border-b px-4 py-2 text-left">End Time</th>
                  <th className="border-b px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-gray-50">
                    <td className="border-b px-4 py-2">
                      {session.student?.name ?? "Unknown Student"}
                    </td>
                    <td className="border-b px-4 py-2">
                      {session.tutor?.name ?? "Unknown Tutor"}
                    </td>
                    <td className="border-b px-4 py-2">
                      {formatDateTime(session.startTime)}
                    </td>
                    <td className="border-b px-4 py-2">
                      {formatDateTime(session.endTime)}
                    </td>
                    <td className="border-b px-4 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{session.status}</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(session.id)}
                          className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                        >
                          Cancel / Delete
                        </button>
                      </div>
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
