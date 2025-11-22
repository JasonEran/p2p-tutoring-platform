'use client';

import { useEffect, useMemo, useState } from "react";

type AvailabilitySlot = {
  id?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

const DAYS = [
  { label: "Sunday", value: 0 },
  { label: "Monday", value: 1 },
  { label: "Tuesday", value: 2 },
  { label: "Wednesday", value: 3 },
  { label: "Thursday", value: 4 },
  { label: "Friday", value: 5 },
  { label: "Saturday", value: 6 },
];

const TIME_OPTIONS = Array.from({ length: 24 }, (_, hour) => {
  const value = hour.toString().padStart(2, "0");
  return `${value}:00`;
});

const defaultSlots: AvailabilitySlot[] = DAYS.map((day) => ({
  dayOfWeek: day.value,
  startTime: "",
  endTime: "",
}));

const groupSlotsByDay = (slots: AvailabilitySlot[]) =>
  DAYS.map((day) => ({
    day: day.value,
    label: day.label,
    slots: slots.filter((slot) => slot.dayOfWeek === day.value),
  }));

export default function TutorSchedulePage() {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAvailability = async () => {
      try {
        const response = await fetch("/api/my/availability");
        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Only tutors can manage availability.");
          }
          throw new Error("Failed to load availability.");
        }

        const data = (await response.json()) as AvailabilitySlot[];
        setSlots(data.length ? data : defaultSlots);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error.");
      } finally {
        setLoading(false);
      }
    };

    fetchAvailability();
  }, []);

  const groupedSlots = useMemo(() => groupSlotsByDay(slots), [slots]);

  const addSlot = (dayOfWeek: number) => {
    setSlots((prev) => [
      ...prev,
      {
        id: undefined,
        dayOfWeek,
        startTime: "",
        endTime: "",
      },
    ]);
  };

  const updateSlot = (index: number, updates: Partial<AvailabilitySlot>) => {
    setSlots((prev) =>
      prev.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, ...updates } : slot,
      ),
    );
  };

  const removeSlot = (index: number) => {
    setSlots((prev) => prev.filter((_, slotIndex) => slotIndex !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(null);
    setSaveError(null);

    try {
      const payload = slots
        .filter((slot) => slot.startTime && slot.endTime)
        .map((slot) => ({
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
        }));

      const response = await fetch("/api/my/availability", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to save availability.",
        );
      }

      setSaveSuccess("Schedule saved successfully.");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <p>Loading availability...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-gray-900">
          Weekly Availability
        </h1>
        <p className="text-sm text-gray-600">
          Define the recurring slots when students can request sessions with you.
          All times are treated as local time.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        {groupedSlots.map((group) => (
          <div
            key={group.day}
            className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                {group.label}
              </h3>
              <button
                type="button"
                onClick={() => addSlot(group.day)}
                className="rounded-full border border-gray-300 px-2 py-1 text-xs text-gray-700 transition hover:bg-gray-100"
              >
                + Add Slot
              </button>
            </div>

            {group.slots.length === 0 ? (
              <p className="text-sm text-gray-500">
                No availability for this day.
              </p>
            ) : (
              <div className="space-y-2">
                {group.slots.map((slot) => {
                  const slotIndex = slots.findIndex(
                    (globalSlot) =>
                      globalSlot.dayOfWeek === slot.dayOfWeek &&
                      globalSlot.startTime === slot.startTime &&
                      globalSlot.endTime === slot.endTime,
                  );

                  return (
                    <div
                      key={`${slot.dayOfWeek}-${slotIndex}`}
                      className="flex items-center gap-3 rounded border border-gray-100 bg-gray-50 p-3"
                    >
                      <select
                        value={slot.startTime}
                        onChange={(event) =>
                          updateSlot(slotIndex, { startTime: event.target.value })
                        }
                        className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm"
                      >
                        <option value="">Start</option>
                        {TIME_OPTIONS.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                      <select
                        value={slot.endTime}
                        onChange={(event) =>
                          updateSlot(slotIndex, { endTime: event.target.value })
                        }
                        className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm"
                      >
                        <option value="">End</option>
                        {TIME_OPTIONS.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSlot(slotIndex)}
                        className="rounded bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                        title="Remove time range"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#111827] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Schedule"}
        </button>
        {saveSuccess ? (
          <p className="text-sm text-green-600">{saveSuccess}</p>
        ) : null}
        {saveError ? <p className="text-sm text-red-600">{saveError}</p> : null}
      </div>
    </div>
  );
}
