-- Forward-only DDL migration for ClinicContract matching frontend/prisma/schema.prisma
CREATE TABLE IF NOT EXISTS "ClinicContract" (
    "id" TEXT NOT NULL,
    "leadEntityId" TEXT,
    "businessId" TEXT,
    "clinicName" TEXT NOT NULL,
    "doctorName" TEXT NOT NULL,
    "doctorEmail" TEXT NOT NULL,
    "doctorPhone" TEXT NOT NULL,
    "clinicAddress" TEXT,
    "city" TEXT DEFAULT 'Pune',
    "detectedProblems" TEXT,
    "clinicProvides" JSONB NOT NULL,
    "docodoProvides" JSONB NOT NULL,
    "setupFeeInr" INTEGER NOT NULL DEFAULT 4999,
    "monthlyPlanId" TEXT NOT NULL DEFAULT 'starter',
    "monthlyFeeInr" INTEGER NOT NULL DEFAULT 999,
    "acceptanceToken" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "acceptedAt" TIMESTAMP(3),
    "acceptedByIp" TEXT,
    "setupOrderId" TEXT,
    "setupPaymentId" TEXT,
    "subscriptionId" TEXT,
    "pdfUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClinicContract_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ClinicContract_acceptanceToken_key" ON "ClinicContract"("acceptanceToken");
CREATE INDEX IF NOT EXISTS "ClinicContract_acceptanceToken_idx" ON "ClinicContract"("acceptanceToken");
CREATE INDEX IF NOT EXISTS "ClinicContract_status_idx" ON "ClinicContract"("status");
CREATE INDEX IF NOT EXISTS "ClinicContract_doctorEmail_idx" ON "ClinicContract"("doctorEmail");

-- Enforce RLS by default (service_role bypasses; anon/authenticated denied unless explicitly granted)
ALTER TABLE "ClinicContract" ENABLE ROW LEVEL SECURITY;
