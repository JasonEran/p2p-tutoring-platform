'use client';

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useState,
} from "react";

type University = {
  id: string;
  name: string;
};

type Course = {
  id: string;
  code: string;
  title: string;
  syllabusUrl?: string | null;
  university?: University | null;
};

export default function CoursesPage() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [universityId, setUniversityId] = useState("");
  const [syllabusUrl, setSyllabusUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isCreateUploadLoading, setIsCreateUploadLoading] = useState(false);
  const [createUploadError, setCreateUploadError] = useState<string | null>(
    null,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({
    code: "",
    title: "",
    syllabusUrl: "",
  });
  const [isEditUploadLoading, setIsEditUploadLoading] = useState(false);
  const [editUploadError, setEditUploadError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [unisRes, coursesRes] = await Promise.all([
          fetch("/api/university"),
          fetch("/api/courses"),
        ]);

        if (unisRes.ok) {
          const uniData = await unisRes.json();
          setUniversities(uniData);
          if (uniData?.length && !universityId) {
            setUniversityId(uniData[0].id);
          }
        } else {
          console.error("Failed to load universities");
        }

        if (coursesRes.ok) {
          const courseData = await coursesRes.json();
          setCourses(courseData);
        } else {
          console.error("Failed to load courses");
        }
      } catch (error) {
        console.error("Failed to fetch initial data", error);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshCourses = async () => {
    try {
      const res = await fetch("/api/courses");
      if (res.ok) {
        const data = await res.json();
        setCourses(data);
      } else {
        console.error("Failed to refresh courses list");
      }
    } catch (error) {
      console.error("Failed to refresh courses", error);
    }
  };

  const uploadSyllabusFile = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || typeof data?.url !== "string") {
      const errorMessage =
        typeof data?.error === "string"
          ? data.error
          : "Failed to upload syllabus.";
      throw new Error(errorMessage);
    }

    return data.url as string;
  };

  const handleCreateFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setCreateUploadError(null);
    setIsCreateUploadLoading(true);

    try {
      const uploadedUrl = await uploadSyllabusFile(file);
      setSyllabusUrl(uploadedUrl);
    } catch (error) {
      setCreateUploadError(
        error instanceof Error ? error.message : "Failed to upload syllabus.",
      );
    } finally {
      setIsCreateUploadLoading(false);
      event.target.value = "";
    }
  };

  const handleEditFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setEditUploadError(null);
    setIsEditUploadLoading(true);

    try {
      const uploadedUrl = await uploadSyllabusFile(file);
      setEditFormData((prev) => ({ ...prev, syllabusUrl: uploadedUrl }));
    } catch (error) {
      setEditUploadError(
        error instanceof Error ? error.message : "Failed to upload syllabus.",
      );
    } finally {
      setIsEditUploadLoading(false);
      event.target.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          title,
          universityId,
          syllabusUrl: syllabusUrl || undefined,
        }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to create course", errorBody);
        return;
      }

      setCode("");
      setTitle("");
      setSyllabusUrl("");
      setCreateUploadError(null);
      if (universities.length) {
        setUniversityId(universities[0].id);
      }

      await refreshCourses();
    } catch (error) {
      console.error("Failed to create course", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/courses/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to delete course", errorBody);
        alert("Failed to delete course");
        return;
      }

      setCourses((prev) => prev.filter((course) => course.id !== id));
    } catch (error) {
      console.error("Failed to delete course", error);
      alert("Failed to delete course");
    }
  };

  const handleEditClick = (course: Course) => {
    setEditingId(course.id);
    setEditFormData({
      code: course.code,
      title: course.title,
      syllabusUrl: course.syllabusUrl ?? "",
    });
    setEditUploadError(null);
  };

  const handleCancelClick = () => {
    setEditingId(null);
    setEditFormData({ code: "", title: "", syllabusUrl: "" });
    setEditUploadError(null);
    setIsEditUploadLoading(false);
  };

  const handleEditFormChange = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const { name, value } = event.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveClick = async (id: string) => {
    if (isEditUploadLoading) return;
    try {
      const res = await fetch(`/api/courses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error("Failed to update course", errorBody);
        alert("Failed to update course");
        return;
      }

      const updatedCourse = await res.json();
      setCourses((prev) =>
        prev.map((course) => (course.id === id ? updatedCourse : course)),
      );
      setEditUploadError(null);
      handleCancelClick();
    } catch (error) {
      console.error("Failed to update course", error);
      alert("Failed to update course");
    }
  };

  return (
    <div className="space-y-8 p-6">
      <section>
        <h2 className="text-xl font-semibold mb-4">Create New Course</h2>
        <form onSubmit={handleSubmit} className="space-y-3 max-w-md">
          <input
            type="text"
            placeholder="Course Code (e.g., CS101)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
          <input
            type="text"
            placeholder="Course Title (e.g., Intro to CS)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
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
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              Course Syllabus (PDF or DOCX)
            </label>
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleCreateFileChange}
              disabled={isCreateUploadLoading}
              className="w-full text-sm"
            />
            {isCreateUploadLoading && (
              <p className="text-xs text-gray-500">Uploading...</p>
            )}
            {createUploadError && (
              <p className="text-xs text-red-600">{createUploadError}</p>
            )}
            {syllabusUrl && (
              <a
                href={syllabusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                View Syllabus
              </a>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting || isCreateUploadLoading}
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create Course"}
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Existing Courses</h2>
        {courses.length === 0 ? (
          <p>No courses found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="border-b px-4 py-2 text-left">Code</th>
                  <th className="border-b px-4 py-2 text-left">Title</th>
                  <th className="border-b px-4 py-2 text-left">University</th>
                  <th className="border-b px-4 py-2 text-left">Syllabus</th>
                  <th className="border-b px-4 py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course.id} className="hover:bg-gray-50">
                    <td className="border-b px-4 py-2">
                      {editingId === course.id ? (
                        <input
                          type="text"
                          name="code"
                          value={editFormData.code}
                          onChange={handleEditFormChange}
                          className="w-full rounded border px-2 py-1"
                        />
                      ) : (
                        course.code
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === course.id ? (
                        <input
                          type="text"
                          name="title"
                          value={editFormData.title}
                          onChange={handleEditFormChange}
                          className="w-full rounded border px-2 py-1"
                        />
                      ) : (
                        course.title
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {course.university?.name ?? "N/A"}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === course.id ? (
                        <div className="space-y-2 text-sm">
                          <input
                            type="file"
                            accept=".pdf,.docx"
                            onChange={handleEditFileChange}
                            disabled={isEditUploadLoading}
                            className="w-full text-xs"
                          />
                          {isEditUploadLoading && (
                            <p className="text-xs text-gray-500">
                              Uploading...
                            </p>
                          )}
                          {editUploadError && (
                            <p className="text-xs text-red-600">
                              {editUploadError}
                            </p>
                          )}
                          {editFormData.syllabusUrl ? (
                            <a
                              href={editFormData.syllabusUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-medium text-blue-600 hover:underline"
                            >
                              View Syllabus
                            </a>
                          ) : (
                            <p className="text-xs text-gray-500">
                              No syllabus uploaded.
                            </p>
                          )}
                        </div>
                      ) : course.syllabusUrl ? (
                        <a
                          href={course.syllabusUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-blue-600 hover:underline"
                        >
                          View Syllabus
                        </a>
                      ) : (
                        <span className="text-sm text-gray-500">
                          No syllabus
                        </span>
                      )}
                    </td>
                    <td className="border-b px-4 py-2">
                      {editingId === course.id ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveClick(course.id)}
                            disabled={isEditUploadLoading}
                            className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditClick(course)}
                            className="rounded bg-gray-200 px-3 py-1 text-gray-800 hover:bg-gray-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(course.id)}
                            className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                          >
                            Delete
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
