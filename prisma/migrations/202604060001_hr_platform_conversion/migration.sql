-- HR platform conversion migration
-- Adds OAuth account linkage and HR domain entities while preserving legacy tables.

DO $$
BEGIN
  CREATE TYPE "AuthProvider" AS ENUM ('ROBLOX', 'DISCORD');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'LATE', 'ABSENT', 'REMOTE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "LeaveStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "HRCaseType" AS ENUM ('WARNING', 'PERFORMANCE', 'CONDUCT', 'POLICY', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "HRCaseStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "NotificationType" AS ENUM ('LEAVE', 'REVIEW', 'ANNOUNCEMENT', 'CASE', 'POLICY', 'SYSTEM');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "OnboardingStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS "email" TEXT,
  ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "primaryAuthProvider" "AuthProvider";

CREATE UNIQUE INDEX IF NOT EXISTS "user_email_key" ON "user"("email");

CREATE TABLE IF NOT EXISTS "AuthAccount" (
  "id" UUID PRIMARY KEY,
  "userId" BIGINT NOT NULL,
  "provider" "AuthProvider" NOT NULL,
  "providerUserId" TEXT NOT NULL,
  "providerEmail" TEXT,
  "providerUsername" TEXT,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "tokenExpiresAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "AuthAccount_provider_providerUserId_key" ON "AuthAccount"("provider", "providerUserId");
CREATE INDEX IF NOT EXISTS "AuthAccount_userId_idx" ON "AuthAccount"("userId");

ALTER TABLE "AuthAccount"
  ADD CONSTRAINT "AuthAccount_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "Team" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "departmentId" UUID,
  "leadId" BIGINT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "Team_workspaceGroupId_name_key" ON "Team"("workspaceGroupId", "name");
CREATE INDEX IF NOT EXISTS "Team_workspaceGroupId_departmentId_idx" ON "Team"("workspaceGroupId", "departmentId");

ALTER TABLE "Team"
  ADD CONSTRAINT "Team_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Team"
  ADD CONSTRAINT "Team_departmentId_fkey"
  FOREIGN KEY ("departmentId") REFERENCES "department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "EmployeeProfile" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "userId" BIGINT NOT NULL,
  "employeeCode" TEXT,
  "jobTitle" TEXT,
  "employmentType" TEXT,
  "startDate" TIMESTAMP(3),
  "managerId" BIGINT,
  "phone" TEXT,
  "emergencyContact" JSONB,
  "address" TEXT,
  "departmentId" UUID,
  "teamId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "EmployeeProfile_workspaceGroupId_userId_key" ON "EmployeeProfile"("workspaceGroupId", "userId");
CREATE INDEX IF NOT EXISTS "EmployeeProfile_workspaceGroupId_departmentId_idx" ON "EmployeeProfile"("workspaceGroupId", "departmentId");
CREATE INDEX IF NOT EXISTS "EmployeeProfile_workspaceGroupId_teamId_idx" ON "EmployeeProfile"("workspaceGroupId", "teamId");

ALTER TABLE "EmployeeProfile"
  ADD CONSTRAINT "EmployeeProfile_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EmployeeProfile"
  ADD CONSTRAINT "EmployeeProfile_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EmployeeProfile"
  ADD CONSTRAINT "EmployeeProfile_departmentId_fkey"
  FOREIGN KEY ("departmentId") REFERENCES "department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "EmployeeProfile"
  ADD CONSTRAINT "EmployeeProfile_teamId_fkey"
  FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AttendanceRecord" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "userId" BIGINT NOT NULL,
  "clockInAt" TIMESTAMP(3) NOT NULL,
  "clockOutAt" TIMESTAMP(3),
  "minutesWorked" INTEGER,
  "status" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX IF NOT EXISTS "AttendanceRecord_workspaceGroupId_clockInAt_idx" ON "AttendanceRecord"("workspaceGroupId", "clockInAt");
CREATE INDEX IF NOT EXISTS "AttendanceRecord_workspaceGroupId_userId_idx" ON "AttendanceRecord"("workspaceGroupId", "userId");

ALTER TABLE "AttendanceRecord"
  ADD CONSTRAINT "AttendanceRecord_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AttendanceRecord"
  ADD CONSTRAINT "AttendanceRecord_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "LeaveRequest" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "userId" BIGINT NOT NULL,
  "leaveType" TEXT NOT NULL,
  "startDate" TIMESTAMP(3) NOT NULL,
  "endDate" TIMESTAMP(3) NOT NULL,
  "reason" TEXT,
  "status" "LeaveStatus" NOT NULL DEFAULT 'PENDING',
  "reviewedById" BIGINT,
  "reviewedAt" TIMESTAMP(3),
  "reviewNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX IF NOT EXISTS "LeaveRequest_workspaceGroupId_status_idx" ON "LeaveRequest"("workspaceGroupId", "status");
CREATE INDEX IF NOT EXISTS "LeaveRequest_workspaceGroupId_userId_idx" ON "LeaveRequest"("workspaceGroupId", "userId");

ALTER TABLE "LeaveRequest"
  ADD CONSTRAINT "LeaveRequest_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LeaveRequest"
  ADD CONSTRAINT "LeaveRequest_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LeaveRequest"
  ADD CONSTRAINT "LeaveRequest_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "user"("userid") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "Announcement" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "authorId" BIGINT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "isPinned" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX IF NOT EXISTS "Announcement_workspaceGroupId_publishedAt_idx" ON "Announcement"("workspaceGroupId", "publishedAt");

ALTER TABLE "Announcement"
  ADD CONSTRAINT "Announcement_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Announcement"
  ADD CONSTRAINT "Announcement_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "user"("userid") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "PerformanceReview" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "employeeId" BIGINT NOT NULL,
  "reviewerId" BIGINT NOT NULL,
  "rating" INTEGER NOT NULL,
  "summary" TEXT NOT NULL,
  "goals" TEXT,
  "reviewPeriodStart" TIMESTAMP(3),
  "reviewPeriodEnd" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX IF NOT EXISTS "PerformanceReview_workspaceGroupId_employeeId_idx" ON "PerformanceReview"("workspaceGroupId", "employeeId");

ALTER TABLE "PerformanceReview"
  ADD CONSTRAINT "PerformanceReview_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PerformanceReview"
  ADD CONSTRAINT "PerformanceReview_employeeId_fkey"
  FOREIGN KEY ("employeeId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PerformanceReview"
  ADD CONSTRAINT "PerformanceReview_reviewerId_fkey"
  FOREIGN KEY ("reviewerId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "HRCase" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "subjectUserId" BIGINT NOT NULL,
  "raisedById" BIGINT NOT NULL,
  "category" "HRCaseType" NOT NULL,
  "title" TEXT NOT NULL,
  "details" TEXT NOT NULL,
  "severity" INTEGER NOT NULL DEFAULT 2,
  "status" "HRCaseStatus" NOT NULL DEFAULT 'OPEN',
  "resolution" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "closedAt" TIMESTAMP(3)
);

CREATE INDEX IF NOT EXISTS "HRCase_workspaceGroupId_status_idx" ON "HRCase"("workspaceGroupId", "status");
CREATE INDEX IF NOT EXISTS "HRCase_workspaceGroupId_subjectUserId_idx" ON "HRCase"("workspaceGroupId", "subjectUserId");

ALTER TABLE "HRCase"
  ADD CONSTRAINT "HRCase_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HRCase"
  ADD CONSTRAINT "HRCase_subjectUserId_fkey"
  FOREIGN KEY ("subjectUserId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HRCase"
  ADD CONSTRAINT "HRCase_raisedById_fkey"
  FOREIGN KEY ("raisedById") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "Notification" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "userId" BIGINT NOT NULL,
  "type" "NotificationType" NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "data" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "readAt" TIMESTAMP(3)
);

CREATE INDEX IF NOT EXISTS "Notification_workspaceGroupId_userId_isRead_idx" ON "Notification"("workspaceGroupId", "userId", "isRead");

ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "OnboardingTask" (
  "id" UUID PRIMARY KEY,
  "workspaceGroupId" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "order" INTEGER NOT NULL DEFAULT 0,
  "required" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX IF NOT EXISTS "OnboardingTask_workspaceGroupId_order_idx" ON "OnboardingTask"("workspaceGroupId", "order");

ALTER TABLE "OnboardingTask"
  ADD CONSTRAINT "OnboardingTask_workspaceGroupId_fkey"
  FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "OnboardingAssignment" (
  "id" UUID PRIMARY KEY,
  "taskId" UUID NOT NULL,
  "userId" BIGINT NOT NULL,
  "status" "OnboardingStatus" NOT NULL DEFAULT 'PENDING',
  "completedAt" TIMESTAMP(3),
  "notes" TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS "OnboardingAssignment_taskId_userId_key" ON "OnboardingAssignment"("taskId", "userId");
CREATE INDEX IF NOT EXISTS "OnboardingAssignment_userId_status_idx" ON "OnboardingAssignment"("userId", "status");

ALTER TABLE "OnboardingAssignment"
  ADD CONSTRAINT "OnboardingAssignment_taskId_fkey"
  FOREIGN KEY ("taskId") REFERENCES "OnboardingTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "OnboardingAssignment"
  ADD CONSTRAINT "OnboardingAssignment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("userid") ON DELETE CASCADE ON UPDATE CASCADE;
