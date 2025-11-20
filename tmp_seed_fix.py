# -*- coding: utf-8 -*-
from pathlib import Path
path = Path('prisma/schema.prisma')
text = path.read_text(encoding='utf-8')
marker = '// 实体 4: 一次辅导预??model Session {'
enum_marker = '// --- 枚举 (用于规范数据) ---'
if marker not in text or enum_marker not in text:
    raise SystemExit('markers not found')
before, _, tail = text.partition(marker)
_, _, after = tail.partition(enum_marker)
new_block = '''// 实体 4: 一次辅导预约
model Session {
  id        String        @id @default(cuid())
  startTime DateTime
  endTime   DateTime
  status    SessionStatus @default(PENDING)
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt

  studentId String
  student   User   @relation( StudentSessions, fields: [studentId], references: [id])

  tutorId String
  tutor   User   @relation(TutorSessions, fields: [tutorId], references: [id])

  courseId String
  course   Course @relation(fields: [courseId], references: [id])
}

'''
path.write_text(before + new_block + enum_marker + after, encoding='utf-8')
