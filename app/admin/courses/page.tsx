'use client';

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";

const OSS_BUCKET_NAME = process.env.NEXT_PUBLIC_OSS_BUCKET_NAME ?? "";

const buildSyllabusViewerUrl = (value?: string | null) => {
  if (!value) {
    return "";
  }

  if (value.startsWith("/api/files")) {
    return value;
  }

  if (!value.startsWith("http")) {
    return `/api/files?key=${encodeURIComponent(value)}`;
  }

  try {
    const parsed = new URL(value);
    let path = parsed.pathname.replace(/^\/+/, "");

    if (!path) {
      return "";
    }

    if (OSS_BUCKET_NAME) {
      const prefix = `${OSS_BUCKET_NAME}/`;
      if (path.startsWith(prefix)) {
        path = path.slice(prefix.length);
      }
    } else {
      const segments = path.split("/");
      if (segments.length > 1) {
        path = segments.slice(1).join("/");
      }
    }

    return `/api/files?key=${encodeURIComponent(path)}`;
  } catch {
    return value;
  }
};

type University = {
  id: string;
  name: string;
};

type Course = {
  id: string;
  code: string;
  title: string;
  syllabusUrl?: string | null;
  syllabusText?: string | null;
  embeddingReady?: boolean;
  university?: University | null;
};

export default function CoursesPage() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [currentUniPage, setCurrentUniPage] = useState(1);
  const [currentCoursePage, setCurrentCoursePage] = useState(1);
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
  const [removingSyllabusId, setRemovingSyllabusId] = useState<string | null>(
    null,
  );
  const [removeSyllabusError, setRemoveSyllabusError] = useState<
    string | null
  >(null);
  const [removeSyllabusErrorCourseId, setRemoveSyllabusErrorCourseId] = useState<
    string | null
  >(null);
  const [hasNewSyllabusUpload, setHasNewSyllabusUpload] = useState(false);
  const [analyzingCourseId, setAnalyzingCourseId] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeErrorCourseId, setAnalyzeErrorCourseId] = useState<string | null>(
    null,
  );
  const [embeddingCourseId, setEmbeddingCourseId] = useState<string | null>(null);
  const [embedError, setEmbedError] = useState<string | null>(null);
  const [embedErrorCourseId, setEmbedErrorCourseId] = useState<string | null>(
    null,
  );
  const [isBatchEmbedding, setIsBatchEmbedding] = useState(false);
  const [batchEmbeddingProgress, setBatchEmbeddingProgress] = useState({
    processed: 0,
    total: 0,
  });
  const [batchEmbeddingError, setBatchEmbeddingError] = useState<
    string | null
  >(null);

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

  const COURSES_PER_PAGE = 10;
  const totalCoursePages = Math.max(
    1,
    Math.ceil(courses.length / COURSES_PER_PAGE),
  );

  useEffect(() => {
    if (currentCoursePage > totalCoursePages) {
      setCurrentCoursePage(totalCoursePages);
    }
  }, [totalCoursePages, currentCoursePage]);

  const paginatedCourses = useMemo(() => {
    const start = (currentCoursePage - 1) * COURSES_PER_PAGE;
    return courses.slice(start, start + COURSES_PER_PAGE);
  }, [courses, currentCoursePage]);

  const UNIVERSITIES_PER_PAGE = 10;
  const totalUniPages = Math.max(
    1,
    Math.ceil(universities.length / UNIVERSITIES_PER_PAGE),
  );

  useEffect(() => {
    if (currentUniPage > totalUniPages) {
      setCurrentUniPage(totalUniPages);
    }
  }, [totalUniPages, currentUniPage]);

  const paginatedUniversities = useMemo(() => {
    const start = (currentUniPage - 1) * UNIVERSITIES_PER_PAGE;
    return universities.slice(start, start + UNIVERSITIES_PER_PAGE);
  }, [universities, currentUniPage]);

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
      setHasNewSyllabusUpload(true);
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
    const normalizedSyllabusLink = buildSyllabusViewerUrl(syllabusUrl);

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          title,
          universityId,
          syllabusUrl: normalizedSyllabusLink || undefined,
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
    setHasNewSyllabusUpload(false);
  };

  const handleCancelClick = () => {
    setEditingId(null);
    setEditFormData({ code: "", title: "", syllabusUrl: "" });
    setEditUploadError(null);
    setIsEditUploadLoading(false);
    setHasNewSyllabusUpload(false);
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
      const payload = {
        ...editFormData,
        syllabusUrl: editFormData.syllabusUrl
          ? buildSyllabusViewerUrl(editFormData.syllabusUrl)
          : "",
      };

      const res = await fetch(`/api/courses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
      setHasNewSyllabusUpload(false);
      handleCancelClick();
    } catch (error) {
      console.error("Failed to update course", error);
      alert("Failed to update course");
    }
  };

  const handleRemoveSyllabus = async (id: string) => {
    setRemoveSyllabusError(null);
    setRemoveSyllabusErrorCourseId(null);
    setRemovingSyllabusId(id);
    try {
      const res = await fetch(`/api/courses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syllabusUrl: "", syllabusText: "" }),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        const message =
          typeof errorBody?.error === "string"
            ? errorBody.error
            : "Failed to remove syllabus.";
        setRemoveSyllabusError(message);
        setRemoveSyllabusErrorCourseId(id);
        return;
      }

      const updatedCourse = await res.json();
      setCourses((prev) =>
        prev.map((course) => (course.id === id ? updatedCourse : course)),
      );
      if (editingId === id) {
        setEditFormData((prev) => ({ ...prev, syllabusUrl: "" }));
        setHasNewSyllabusUpload(false);
      }
      setRemoveSyllabusError(null);
      setRemoveSyllabusErrorCourseId(null);
    } catch (error) {
      setRemoveSyllabusError(
        error instanceof Error ? error.message : "Failed to remove syllabus.",
      );
      setRemoveSyllabusErrorCourseId(id);
    } finally {
      setRemovingSyllabusId(null);
    }
  };

  const handleAnalyzeSyllabus = async (id: string) => {
    setAnalyzeError(null);
    setAnalyzeErrorCourseId(null);
    setAnalyzingCourseId(id);
    try {
      const res = await fetch(`/api/courses/${id}/parse`, {
        method: "POST",
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        const message =
          typeof errorBody?.error === "string"
            ? errorBody.error
            : "Failed to analyze syllabus.";
        setAnalyzeError(message);
        setAnalyzeErrorCourseId(id);
        return;
      }

      await refreshCourses();
    } catch (error) {
      setAnalyzeError(
        error instanceof Error ? error.message : "Failed to analyze syllabus.",
      );
      setAnalyzeErrorCourseId(id);
    } finally {
      setAnalyzingCourseId(null);
    }
  };

  const embedCourseRequest = async (id: string) => {
    const res = await fetch(`/api/courses/${id}/embed`, {
      method: "POST",
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      const message =
        typeof errorBody?.error === "string"
          ? errorBody.error
          : "Failed to generate embedding.";
      throw new Error(message);
    }
  };

  const handleEmbedCourse = async (id: string) => {
    setEmbedError(null);
    setEmbedErrorCourseId(null);
    setEmbeddingCourseId(id);
    try {
      await embedCourseRequest(id);
      await refreshCourses();
    } catch (error) {
      setEmbedError(
        error instanceof Error ? error.message : "Failed to generate embedding.",
      );
      setEmbedErrorCourseId(id);
    } finally {
      setEmbeddingCourseId(null);
    }
  };

  const handleBatchEmbed = async () => {
    const eligible = courses.filter((course) => course.syllabusText);
    if (!eligible.length) {
      setBatchEmbeddingError("No courses with syllabus available for embedding.");
      return;
    }

    setBatchEmbeddingError(null);
    setIsBatchEmbedding(true);
    setBatchEmbeddingProgress({ processed: 0, total: eligible.length });

    try {
      for (let i = 0; i < eligible.length; i += 1) {
        await embedCourseRequest(eligible[i].id);
        setBatchEmbeddingProgress({
          processed: i + 1,
          total: eligible.length,
        });
      }
      await refreshCourses();
    } catch (error) {
      setBatchEmbeddingError(
        error instanceof Error ? error.message : "Batch embedding failed.",
      );
    } finally {
      setIsBatchEmbedding(false);
    }
  };

  return (
    <div className="space-y-8 bg-[var(--color-background)] p-6 text-[var(--color-text)]">
      <section>
        <h2 className="mb-4 text-xl font-semibold text-gray-900">
          Create New Course
        </h2>
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-lg bg-[var(--color-surface)] p-5 shadow-sm"
        >
          <input
            type="text"
            placeholder="Course Code (e.g., CS101)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 placeholder:text-gray-500 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
            required
          />
          <input
            type="text"
            placeholder="Course Title (e.g., Intro to CS)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 placeholder:text-gray-500 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
            required
          />
          <select
            value={universityId}
            onChange={(e) => setUniversityId(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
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
          <div className="space-y-1 text-gray-900">
            <label className="block text-sm font-medium text-gray-900">
              Course Syllabus (PDF or DOCX)
            </label>
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleCreateFileChange}
              disabled={isCreateUploadLoading}
              className="w-full rounded-md border border-dashed border-gray-300 bg-white p-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
            />
            {isCreateUploadLoading && (
              <p className="text-xs text-gray-600">Uploading...</p>
            )}
            {createUploadError && (
              <p className="text-xs font-medium text-red-600">
                {createUploadError}
              </p>
            )}
            {buildSyllabusViewerUrl(syllabusUrl) && (
              <a
                href={buildSyllabusViewerUrl(syllabusUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[var(--color-accent)] hover:underline"
              >
                View Syllabus
              </a>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting || isCreateUploadLoading}
            className="w-full rounded-md bg-[var(--color-primary)] px-4 py-2 font-medium text-white transition hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create Course"}
          </button>
        </form>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-gray-900">
            University Directory
          </h2>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <button
              type="button"
              onClick={() => setCurrentUniPage((prev) => Math.max(1, prev - 1))}
              disabled={currentUniPage === 1}
              className="rounded-md border border-gray-200 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Prev
            </button>
            <span>
              Page {currentUniPage} / {totalUniPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setCurrentUniPage((prev) => Math.min(totalUniPages, prev + 1))
              }
              disabled={currentUniPage === totalUniPages}
              className="rounded-md border border-gray-200 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Next
            </button>
          </div>
        </div>
        {paginatedUniversities.length === 0 ? (
          <p className="text-sm text-gray-500">No universities available.</p>
        ) : (
          <div className="grid gap-3 rounded-lg bg-[var(--color-surface)] p-4 shadow-sm lg:grid-cols-2">
            {paginatedUniversities.map((uni) => (
              <div
                key={uni.id}
                className="rounded-md border border-gray-200 bg-white p-4 text-sm text-gray-800"
              >
                <p className="font-semibold text-gray-900">{uni.name}</p>
                <p className="text-xs text-gray-500 break-all">{uni.id}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-gray-900">
            Existing Courses
          </h2>
          <div className="flex flex-col items-end gap-3">
            <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleBatchEmbed}
                disabled={
                  isBatchEmbedding ||
                  courses.every((course) => !course.syllabusText)
                }
                className="rounded-md border border-purple-200 px-4 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isBatchEmbedding ? "Embedding All..." : "Generate All Embeddings"}
              </button>
              {batchEmbeddingError ? (
                <p className="text-xs text-red-600">{batchEmbeddingError}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <button
                type="button"
                onClick={() =>
                  setCurrentCoursePage((prev) => Math.max(1, prev - 1))
                }
                disabled={currentCoursePage === 1}
                className="rounded-md border border-gray-200 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Prev
              </button>
              <span>
                Page {currentCoursePage} / {totalCoursePages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentCoursePage((prev) =>
                    Math.min(totalCoursePages, prev + 1),
                  )
                }
                disabled={currentCoursePage === totalCoursePages}
                className="rounded-md border border-gray-200 px-3 py-1 text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Next
              </button>
            </div>
          </div>
        </div>
        {isBatchEmbedding ? (
          <div className="mb-4 rounded-lg border border-purple-100 bg-purple-50 p-4 text-sm text-purple-800">
            <p className="font-semibold">Generating embeddings...</p>
            <div className="mt-2 h-2 w-full rounded-full bg-purple-200">
              <div
                className="h-full rounded-full bg-purple-600 transition-all"
                style={{
                  width:
                    batchEmbeddingProgress.total > 0
                      ? `${
                          (batchEmbeddingProgress.processed /
                            batchEmbeddingProgress.total) *
                          100
                        }%`
                      : "0%",
                }}
              />
            </div>
            <p className="mt-2 text-xs">
              {batchEmbeddingProgress.processed} /{" "}
              {batchEmbeddingProgress.total} courses processed.
            </p>
          </div>
        ) : null}
        {courses.length === 0 ? (
          <p className="text-gray-700">No courses found.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-[var(--color-surface)] shadow-sm">
            <table className="min-w-full text-left text-sm text-gray-800">
              <thead className="bg-gray-100 text-gray-900">
                <tr>
                  <th className="border-b border-gray-200 px-4 py-3 text-sm font-semibold">
                    Code
                  </th>
                  <th className="border-b border-gray-200 px-4 py-3 text-sm font-semibold">
                    Title
                  </th>
                  <th className="border-b border-gray-200 px-4 py-3 text-sm font-semibold">
                    University
                  </th>
                  <th className="border-b border-gray-200 px-4 py-3 text-sm font-semibold">
                    Syllabus
                  </th>
                  <th className="border-b border-gray-200 px-4 py-3 text-sm font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedCourses.map((course) => (
                  <tr key={course.id} className="border-b border-gray-100">
                    <td className="px-4 py-3 text-gray-800">
                      {editingId === course.id ? (
                        <input
                          type="text"
                          name="code"
                          value={editFormData.code}
                          onChange={handleEditFormChange}
                          className="w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 placeholder:text-gray-500 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
                        />
                      ) : (
                        course.code
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-800">
                      {editingId === course.id ? (
                        <input
                          type="text"
                          name="title"
                          value={editFormData.title}
                          onChange={handleEditFormChange}
                          className="w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 placeholder:text-gray-500 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
                        />
                      ) : (
                        course.title
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-800">
                      {course.university?.name ?? "N/A"}
                    </td>
                    <td className="px-4 py-3 text-gray-800">
                      {(() => {
                        const isEditing = editingId === course.id;
                        const existingLink = buildSyllabusViewerUrl(
                          course.syllabusUrl,
                        );
                        const hasSyllabusText = Boolean(course.syllabusText);
                        const hasEmbedding = Boolean(course.embeddingReady);
                        const embedButtonLabel = hasEmbedding
                          ? "Re-Embed"
                          : "Generate Embedding";
                        const embedButtonBusy =
                          embeddingCourseId === course.id;

                        if (!isEditing) {
                          return (
                            <div className="space-y-2">
                              {existingLink ? (
                                <a
                                  href={existingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-medium text-[var(--color-accent)] hover:underline"
                                >
                                  View Syllabus
                                </a>
                              ) : (
                                <span className="text-sm text-gray-500">
                                  No syllabus
                                </span>
                              )}
                              {course.syllabusUrl ? (
                                course.syllabusText ? (
                                  <span
                                    title={course.syllabusText.slice(0, 100)}
                                    className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700"
                                  >
                                    Analyzed
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAnalyzeSyllabus(course.id)
                                    }
                                    disabled={analyzingCourseId === course.id}
                                    className="rounded-md border border-[var(--color-border)] px-3 py-1 text-xs font-medium text-[var(--color-primary)] transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {analyzingCourseId === course.id
                                      ? "Analyzing..."
                                      : "Analyze Syllabus"}
                                  </button>
                                )
                              ) : null}
                              {hasSyllabusText ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  {hasEmbedding ? (
                                    <span className="inline-flex items-center rounded-full bg-purple-50 px-3 py-0.5 text-xs font-semibold text-purple-700">
                                      AI Ready
                                    </span>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => handleEmbedCourse(course.id)}
                                    disabled={embedButtonBusy}
                                    className="rounded-md border border-purple-200 px-3 py-1 text-xs font-medium text-purple-700 transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {embedButtonBusy ? "Embedding..." : embedButtonLabel}
                                  </button>
                                </div>
                              ) : null}
                              {course.syllabusText ? (
                                <p
                                  className="text-xs text-gray-500"
                                  title={course.syllabusText.slice(0, 200)}
                                >
                                  {course.syllabusText.slice(0, 100)}
                                  {course.syllabusText.length > 100 ? "…" : ""}
                                </p>
                              ) : null}
                              {analyzeError &&
                                analyzeErrorCourseId === course.id && (
                                  <p className="text-xs text-red-600">
                                    {analyzeError}
                                  </p>
                                )}
                              {embedError &&
                                embedErrorCourseId === course.id && (
                                  <p className="text-xs text-red-600">
                                    {embedError}
                                  </p>
                                )}
                            </div>
                          );
                        }

                        const newUploadLink = buildSyllabusViewerUrl(
                          editFormData.syllabusUrl,
                        );
                        const showNewUpload =
                          hasNewSyllabusUpload &&
                          !!newUploadLink &&
                          newUploadLink !== existingLink;

                        return (
                          <div className="space-y-3 text-sm text-gray-900">
                            <input
                              type="file"
                              accept=".pdf,.docx"
                              onChange={handleEditFileChange}
                              disabled={isEditUploadLoading}
                              className="w-full rounded-md border border-dashed border-gray-300 bg-white p-2 text-xs text-gray-900 placeholder:text-gray-500 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
                            />
                            {isEditUploadLoading && (
                              <p className="text-xs text-gray-600">
                                Uploading...
                              </p>
                            )}
                            {editUploadError && (
                              <p className="text-xs text-red-600">
                                {editUploadError}
                              </p>
                            )}
                            {showNewUpload && newUploadLink ? (
                              <div className="rounded-lg bg-[var(--color-accent-soft)]/80 p-2 text-xs text-[var(--color-accent)]">
                                <a
                                  href={newUploadLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-medium hover:underline"
                                >
                                  Preview newly uploaded syllabus
                                </a>
                              </div>
                            ) : null}
                            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3">
                              <p className="text-xs uppercase tracking-wide text-gray-500">
                                Uploaded Files
                              </p>
                              {existingLink ? (
                                <div className="mt-2 flex items-center justify-between gap-3 text-xs">
                                  <a
                                    href={existingLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-medium text-[var(--color-accent)] hover:underline"
                                  >
                                    View current syllabus
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSyllabus(course.id)}
                                    disabled={removingSyllabusId === course.id}
                                    className="rounded-md border border-transparent bg-red-50 px-2 py-1 text-[11px] font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {removingSyllabusId === course.id
                                      ? "Removing..."
                                      : "Remove"}
                                  </button>
                                </div>
                              ) : (
                                <p className="mt-2 text-xs text-gray-500">
                                  No syllabus uploaded for this course.
                                </p>
                              )}
                            {removeSyllabusError &&
                              removeSyllabusErrorCourseId === course.id && (
                                <p className="mt-2 text-xs text-red-600">
                                  {removeSyllabusError}
                                </p>
                              )}
                            </div>
                            {course.syllabusUrl ? (
                              course.syllabusText ? (
                                <span
                                  title={course.syllabusText.slice(0, 100)}
                                  className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700"
                                >
                                  Analyzed
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleAnalyzeSyllabus(course.id)}
                                  disabled={analyzingCourseId === course.id}
                                  className="rounded-md border border-[var(--color-border)] px-3 py-1 text-xs font-medium text-[var(--color-primary)] transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {analyzingCourseId === course.id
                                    ? "Analyzing..."
                                    : "Analyze Syllabus"}
                                </button>
                              )
                            ) : null}
                            {course.syllabusText ? (
                              <div className="flex flex-wrap items-center gap-2">
                                {hasEmbedding ? (
                                  <span className="inline-flex items-center rounded-full bg-purple-50 px-3 py-0.5 text-xs font-semibold text-purple-700">
                                    AI Ready
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => handleEmbedCourse(course.id)}
                                  disabled={embeddingCourseId === course.id}
                                  className="rounded-md border border-purple-200 px-3 py-1 text-xs font-medium text-purple-700 transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {embeddingCourseId === course.id
                                    ? "Embedding..."
                                    : embedButtonLabel}
                                </button>
                              </div>
                            ) : null}
                            {course.syllabusText ? (
                              <p
                                className="text-xs text-gray-500"
                                title={course.syllabusText.slice(0, 200)}
                              >
                                {course.syllabusText.slice(0, 100)}
                                {course.syllabusText.length > 100 ? "…" : ""}
                              </p>
                            ) : null}
                            {analyzeError &&
                              analyzeErrorCourseId === course.id && (
                                <p className="text-xs text-red-600">
                                  {analyzeError}
                                </p>
                              )}
                            {embedError &&
                              embedErrorCourseId === course.id && (
                                <p className="text-xs text-red-600">
                                  {embedError}
                                </p>
                              )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3 text-gray-800">
                      {editingId === course.id ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveClick(course.id)}
                            disabled={isEditUploadLoading}
                            className="rounded-md bg-green-600 px-3 py-1 text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelClick}
                            className="rounded-md bg-gray-200 px-3 py-1 text-gray-900 transition hover:bg-gray-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditClick(course)}
                            className="rounded-md bg-gray-200 px-3 py-1 text-gray-900 transition hover:bg-gray-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(course.id)}
                            className="rounded-md bg-red-600 px-3 py-1 text-white transition hover:bg-red-500"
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
