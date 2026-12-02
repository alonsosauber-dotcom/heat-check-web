CREATE TABLE IF NOT EXISTS "TestResult" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "sport" TEXT NOT NULL,
  "zone" TEXT NOT NULL,
  "totalSeconds" INTEGER NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "Reservation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "pack" TEXT NOT NULL,
  "version" TEXT NOT NULL,
  "qty" INTEGER NOT NULL,
  "totalCents" INTEGER NOT NULL,
  "shipCents" INTEGER NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "Reservation_code_key" ON "Reservation"("code");
CREATE INDEX IF NOT EXISTS "Reservation_email_createdAt_idx" ON "Reservation"("email", "createdAt");
