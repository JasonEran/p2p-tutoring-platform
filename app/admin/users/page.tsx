'use client';

import { FormEvent, useEffect, useState } from "react";

type University = {
  id: string;
  name: string;
};

type User = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  university?: University | null;
};

const ROLE_OPTIONS = ["STUDENT", "TUTOR"] as const;

export default function UsersPage() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof ROLE_OPTIONS)[number]>("STUDENT");
  const [universityId, setUniversityId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [universitiesRes, usersRes] = await Promise.all([
          fetch("/api/university"),
          fetch("/api/users"),
        ]);

        if (universitiesRes.ok) {
          const uniData = await universitiesRes.json();
          setUniversities(uniData);
          if (uniData?.length && !universityId) {
            setUniversityId(uniData[0].id);
          }
        } else {
          console.error("Failed to load universities");
        }

        if (usersRes.ok) {
          const userData = await usersRes.json();
          setUsers(userData);
        } else {
          console.error("Failed to load users");
        }
      } catch (error) {
        console.error("Failed to fetch initial data", error);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshUsers = async () => {
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      } else {
        console.error("Failed to refresh users list");
      }
    } catch (error) {
      console.error("Failed to refresh users", error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}`, { method: "DELETE" });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to delete user", errorBody);
        alert("Failed to delete user");
        return;
      }

      setUsers((prev) => prev.filter((user) => user.id !== id));
    } catch (error) {
      console.error("Failed to delete user", error);
      alert("Failed to delete user");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, role, universityId }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to create user", errorBody);
        return;
      }

      setName("");
      setEmail("");
      setRole("STUDENT");
      if (universities.length) {
        setUniversityId(universities[0].id);
      }

      await refreshUsers();
    } catch (error) {
      console.error("Failed to create user", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 p-6">
      <section>
        <h2 className="text-xl font-semibold mb-4">Create New User</h2>
        <form onSubmit={handleSubmit} className="space-y-3 max-w-md">
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
          <select
            value={role}
            onChange={(e) =>
              setRole(e.target.value as (typeof ROLE_OPTIONS)[number])
            }
            className="w-full rounded border px-3 py-2"
            required
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <select
            value={universityId}
            onChange={(e) => setUniversityId(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          >
            <option value="" disabled>
              Select a university
            </option>
            {universities.map((uni) => (
              <option key={uni.id} value={uni.id}>
                {uni.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create User"}
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Existing Users</h2>
        {users.length === 0 ? (
          <p>No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="border-b px-4 py-2 text-left">Name</th>
                  <th className="border-b px-4 py-2 text-left">Email</th>
                  <th className="border-b px-4 py-2 text-left">Role</th>
                  <th className="border-b px-4 py-2 text-left">University</th>
                  <th className="border-b px-4 py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="border-b px-4 py-2">{user.name ?? "-"}</td>
                    <td className="border-b px-4 py-2">{user.email}</td>
                    <td className="border-b px-4 py-2">{user.role}</td>
                    <td className="border-b px-4 py-2">
                      {user.university?.name ?? "N/A"}
                    </td>
                    <td className="border-b px-4 py-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(user.id)}
                        className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                      >
                        Delete
                      </button>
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
