'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type University = {
  id: string;
  name: string;
};

export default function CreateUniversityPage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [universities, setUniversities] = useState<University[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchUniversities = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const response = await fetch("/api/university");

      if (!response.ok) {
        throw new Error("Failed to load universities.");
      }

      const data = (await response.json()) as University[];
      setUniversities(data);
    } catch (error) {
      setListError(
        error instanceof Error ? error.message : "Failed to load universities.",
      );
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUniversities();
  }, [fetchUniversities]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/university/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const error =
          typeof data?.error === "string"
            ? data.error
            : "Failed to delete university.";
        throw new Error(error);
      }

      setUniversities((prev) => prev.filter((university) => university.id !== id));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unexpected error occurred.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setErrorMessage("University name is required.");
      setSuccessMessage(null);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await fetch("/api/university", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const error =
          typeof data?.error === "string"
            ? data.error
            : "Failed to create university.";
        throw new Error(error);
      }

      setSuccessMessage("University created successfully.");
      setName("");
      fetchUniversities();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (university: University) => {
    setEditingId(university.id);
    setEditingName(university.name);
    setErrorMessage(null);
  };

  const handleCancelClick = () => {
    setEditingId(null);
    setEditingName("");
  };

  const handleSaveClick = async (id: string) => {
    const trimmedName = editingName.trim();
    if (!trimmedName) {
      setErrorMessage("University name is required.");
      return;
    }

    setErrorMessage(null);

    try {
      const response = await fetch(`/api/university/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const error =
          typeof data?.error === "string"
            ? data.error
            : "Failed to update university.";
        throw new Error(error);
      }

      setUniversities((prev) =>
        prev.map((university) =>
          university.id === id
            ? { ...university, name: trimmedName }
            : university,
        ),
      );
      setEditingId(null);
      setEditingName("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unexpected error occurred.",
      );
    }
  };

  const UNIVERSITIES_PER_PAGE = 10;
  const totalPages = Math.max(
    1,
    Math.ceil(universities.length / UNIVERSITIES_PER_PAGE),
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const paginatedUniversities = useMemo(() => {
    const start = (currentPage - 1) * UNIVERSITIES_PER_PAGE;
    return universities.slice(start, start + UNIVERSITIES_PER_PAGE);
  }, [universities, currentPage]);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Create New University</h1>

      <section className="flex flex-col gap-3 rounded border border-gray-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">Existing Universities</h2>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="rounded border border-gray-300 px-2 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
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
              className="rounded border border-gray-300 px-2 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Next
            </button>
          </div>
        </div>
        {listLoading && <p className="text-sm text-gray-600">Loading...</p>}
        {!listLoading && listError && (
          <p className="text-sm text-red-600">{listError}</p>
        )}
        {!listLoading && !listError && universities.length === 0 && (
          <p className="text-sm text-gray-600">No universities found.</p>
        )}
        {!listLoading && !listError && universities.length > 0 && (
          <ul className="space-y-2 text-sm text-gray-800">
            {paginatedUniversities.map((university) => {
              const isEditing = editingId === university.id;
              return (
                <li
                  key={university.id}
                  className="flex items-center justify-between gap-3 rounded border border-gray-100 px-3 py-2"
                >
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(event) => setEditingName(event.target.value)}
                      className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                    />
                  ) : (
                    <span className="flex-1">{university.name}</span>
                  )}

                  <div className="flex gap-2">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveClick(university.id)}
                          className="rounded bg-green-600 px-3 py-1 text-white text-xs disabled:opacity-60"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelClick}
                          className="rounded bg-gray-300 px-3 py-1 text-xs text-gray-900"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEditClick(university)}
                          className="rounded bg-gray-200 px-3 py-1 text-xs text-gray-900"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(university.id)}
                          disabled={deletingId === university.id}
                          className="rounded bg-red-600 px-3 py-1 text-white text-xs disabled:opacity-60"
                        >
                          {deletingId === university.id ? "Deleting..." : "Delete"}
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">University Name</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="rounded border border-gray-300 px-3 py-2 text-base"
            placeholder="e.g., National University"
            disabled={loading}
          />
        </label>

        <button
          type="submit"
          disabled={loading}
        className="rounded bg-[var(--color-primary)] px-4 py-2 text-white transition hover:bg-[#111827] disabled:opacity-60"
        >
          {loading ? "Submitting..." : "Create University"}
        </button>
      </form>

      {successMessage && (
        <p className="text-sm text-green-600">{successMessage}</p>
      )}
      {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}
    </main>
  );
}
