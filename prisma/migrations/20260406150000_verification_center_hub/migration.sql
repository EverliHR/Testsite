-- Verification center and hub commerce extension
DO $$
BEGIN
  CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING', 'APPROVED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  CREATE TYPE "HubItemType" AS ENUM ('ITEM', 'SERVICE', 'PACKAGE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

CREATE TABLE IF NOT EXISTS "VerificationSubmission" (
  "id" UUID NOT NULL,
  "workspaceGroupId" INTEGER NOT NULL,
  "userId" BIGINT NOT NULL,
  "status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  "submissionText" TEXT,
  "evidenceUrl" TEXT,
  "submittedAt" TIMESTAMP(3),
  "reviewedById" BIGINT,
  "reviewedAt" TIMESTAMP(3),
  "reviewNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "VerificationSubmission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "VerificationSubmission_workspaceGroupId_userId_key"
  ON "VerificationSubmission"("workspaceGroupId", "userId");

CREATE INDEX IF NOT EXISTS "VerificationSubmission_workspaceGroupId_status_idx"
  ON "VerificationSubmission"("workspaceGroupId", "status");

CREATE TABLE IF NOT EXISTS "HubItem" (
  "id" UUID NOT NULL,
  "workspaceGroupId" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "priceCents" INTEGER NOT NULL,
  "itemType" "HubItemType" NOT NULL DEFAULT 'SERVICE',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HubItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "HubItem_workspaceGroupId_isActive_idx"
  ON "HubItem"("workspaceGroupId", "isActive");

CREATE TABLE IF NOT EXISTS "HubOrder" (
  "id" UUID NOT NULL,
  "workspaceGroupId" INTEGER NOT NULL,
  "userId" BIGINT NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "totalCents" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HubOrder_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "HubOrder_workspaceGroupId_userId_createdAt_idx"
  ON "HubOrder"("workspaceGroupId", "userId", "createdAt");

CREATE TABLE IF NOT EXISTS "HubOrderItem" (
  "id" UUID NOT NULL,
  "orderId" UUID NOT NULL,
  "itemId" UUID NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "unitPriceCents" INTEGER NOT NULL,
  "lineTotalCents" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HubOrderItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "HubOrderItem_orderId_idx"
  ON "HubOrderItem"("orderId");

CREATE INDEX IF NOT EXISTS "HubOrderItem_itemId_idx"
  ON "HubOrderItem"("itemId");

DO $$
BEGIN
  ALTER TABLE "VerificationSubmission"
    ADD CONSTRAINT "VerificationSubmission_workspaceGroupId_fkey"
    FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  ALTER TABLE "VerificationSubmission"
    ADD CONSTRAINT "VerificationSubmission_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("userid")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  ALTER TABLE "VerificationSubmission"
    ADD CONSTRAINT "VerificationSubmission_reviewedById_fkey"
    FOREIGN KEY ("reviewedById") REFERENCES "user"("userid")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  ALTER TABLE "HubItem"
    ADD CONSTRAINT "HubItem_workspaceGroupId_fkey"
    FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  ALTER TABLE "HubOrder"
    ADD CONSTRAINT "HubOrder_workspaceGroupId_fkey"
    FOREIGN KEY ("workspaceGroupId") REFERENCES "workspace"("groupId")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  ALTER TABLE "HubOrder"
    ADD CONSTRAINT "HubOrder_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("userid")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  ALTER TABLE "HubOrderItem"
    ADD CONSTRAINT "HubOrderItem_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "HubOrder"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  ALTER TABLE "HubOrderItem"
    ADD CONSTRAINT "HubOrderItem_itemId_fkey"
    FOREIGN KEY ("itemId") REFERENCES "HubItem"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;
