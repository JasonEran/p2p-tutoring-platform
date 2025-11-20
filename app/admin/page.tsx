export default function AdminDashboardPage() {
  return (
    <div className="space-y-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-sm">
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
          Overview
        </p>
        <h1 className="text-3xl font-semibold text-[var(--color-primary)]">
          Dashboard
        </h1>
      </div>
      <p className="text-base text-[var(--color-text)]">
        欢迎来到管理后台。在左侧菜单中选择一个模块开始管理课程、导师和学生。
      </p>
    </div>
  );
}
