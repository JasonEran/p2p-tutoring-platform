'use client';

import Link from "next/link";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";

type University = {
  id: string;
  name: string;
};

type User = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  transcriptUrl?: string | null;
  isVerified?: boolean;
  university?: University | null;
};

const ROLE_OPTIONS = ["STUDENT", "TUTOR"] as const;

export default function UsersPage() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof ROLE_OPTIONS)[number]>("STUDENT");
  const [universityId, setUniversityId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<{
    name: string;
    email: string;
    role: (typeof ROLE_OPTIONS)[number];
  }>({
    name: "",
    email: "",
    role: "STUDENT",
  });

  const normalizeRole = (
    value: string,
  ): (typeof ROLE_OPTIONS)[number] =>
    ROLE_OPTIONS.includes(value as (typeof ROLE_OPTIONS)[number])
      ? (value as (typeof ROLE_OPTIONS)[number])
      : "STUDENT";

  const resetEditState = () => {
    setEditingId(null);
    setEditFormData({ name: "", email: "", role: "STUDENT" });
  };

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

  const USERS_PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(users.length / USERS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * USERS_PER_PAGE;
    return users.slice(start, start + USERS_PER_PAGE);
  }, [users, currentPage]);

  const handleEditClick = (user: User) => {
    setEditingId(user.id);
    setEditFormData({
      name: user.name ?? "",
      email: user.email,
      role: normalizeRole(user.role),
    });
  };

  const handleCancelClick = () => {
    resetEditState();
  };

  const handleEditFormChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setEditFormData((prev) => ({
      ...prev,
      [name]:
        name === "role"
          ? (value as (typeof ROLE_OPTIONS)[number])
          : value,
    }));
  };

  const handleSaveClick = async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to update user", errorBody);
        alert("Failed to update user");
        return;
      }

      const updatedUser = await res.json();
      setUsers((prev) =>
        prev.map((user) => (user.id === id ? updatedUser : user)),
      );
      resetEditState();
    } catch (error) {
      console.error("Failed to update user", error);
      alert("Failed to update user");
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
      if (editingId === id) {
        resetEditState();
      }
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
            className="rounded bg-[var(--color-primary)] px-4 py-2 text-white transition hover:bg-[#111827] disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create User"}
          </button>
        </form>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Existing Users</h2>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="rounded border border-gray-300 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Prev
            </button>
            <span>
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="rounded border border-gray-300 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Next
            </button>
          </div>
        </div>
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
                  <th className="border-b px-4 py-2 text-left">Transcript</th>
                  <th className="border-b px-4 py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="border-b px-4 py-2">
                      {editingId === user.id ? (
                        <input
                          type="text"
                          name="name"
                          value={editFormData.name}
                          onChange={handleEditFormChange}
                          className="w-full rounded border px-2 py-1"
                        />
                      ) : (
                        user.name ?? "-"
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === user.id ? (
                        <input
                          type="email"
                          name="email"
                          value={editFormData.email}
                          onChange={handleEditFormChange}
                          className="w-full rounded border px-2 py-1"
                        />
                      ) : (
                        user.email
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === user.id ? (
                        <select
                          name="role"
                          value={editFormData.role}
                          onChange={handleEditFormChange}
                          className="w-full rounded border px-2 py-1"
                        >
                          {ROLE_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      ) : (
                        user.role
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {user.university?.name ?? "N/A"}
                    </td>
                    <td className="border-b px-4 py-2">
                      {user.transcriptUrl ? (
                        <a
                          href={user.transcriptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
                        >
                          View Transcript
                        </a>
                      ) : (
                        <span className="text-xs text-gray-400">No upload</span>
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === user.id ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveClick(user.id)}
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
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditClick(user)}
                            className="rounded bg-gray-200 px-3 py-1 text-gray-800 hover:bg-gray-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(user.id)}
                            className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                          >
                            Delete
                          </button>
                          {user.role === "TUTOR" && (
                            <Link
                              href={`/admin/users/${user.id}/manage-courses`}
                              className="rounded bg-[var(--color-accent-soft)] px-3 py-1 text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]/80"
                            >
                              Manage Courses
                            </Link>
                          )}
                          {user.role === "TUTOR" && user.transcriptUrl ? (
                            <button
                              type="button"
                              onClick={async () => {
                                const next = !user.isVerified;
                                try {
                                  const res = await fetch(
                                    `/api/admin/users/${user.id}/verify`,
                                    {
                                      method: "PATCH",
                                      headers: {
                                        "Content-Type": "application/json",
                                      },
                                      body: JSON.stringify({
                                        isVerified: next,
                                      }),
                                    },
                                  );
                                  if (!res.ok) {
                                    const data = await res
                                      .json()
                                      .catch(() => ({}));
                                    throw new Error(
                                      typeof data?.error === "string"
                                        ? data.error
                                        : "Failed to update status.",
                                    );
                                  }
                                  await refreshUsers();
                                } catch (err) {
                                  alert(
                                    err instanceof Error
                                      ? err.message
                                      : "Failed to update verification status.",
                                  );
                                }
                              }}
                              className={`rounded px-3 py-1 text-sm font-semibold text-white ${
                                user.isVerified
                                  ? "bg-red-500 hover:bg-red-600"
                                  : "bg-green-600 hover:bg-green-700"
                              }`}
                            >
                              {user.isVerified ? "Unverify" : "Approve"}
                            </button>
                          ) : null}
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
