-- Align ClinicContract fee defaults with canonical Starter (₹1,499/mo), Growth (₹3,499/mo), and Setup (₹7,999) pricing
ALTER TABLE "ClinicContract" ALTER COLUMN "setupFeeInr" SET DEFAULT 7999;
ALTER TABLE "ClinicContract" ALTER COLUMN "monthlyFeeInr" SET DEFAULT 1499;
