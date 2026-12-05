-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "citext";

-- CreateEnum
CREATE TYPE "EmailLinkPurpose" AS ENUM ('REGISTRATION', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "ExerciseUnit" AS ENUM ('REPETITIONS', 'SECONDS');

-- CreateTable
CREATE TABLE "Account" (
    "id" SERIAL NOT NULL,
    "normalizedEmail" TEXT NOT NULL,
    "passwordHash" TEXT,
    "emailConfirmedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoginAttemptState" (
    "accountId" INTEGER NOT NULL,
    "failedLoginCount" INTEGER NOT NULL DEFAULT 0,
    "failedLoginWindowStartedAt" TIMESTAMPTZ(3),
    "lockedAt" TIMESTAMPTZ(3),

    CONSTRAINT "LoginAttemptState_pkey" PRIMARY KEY ("accountId")
);

-- CreateTable
CREATE TABLE "EmailLink" (
    "accountId" INTEGER NOT NULL,
    "purpose" "EmailLinkPurpose" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),

    CONSTRAINT "EmailLink_pkey" PRIMARY KEY ("accountId","purpose")
);

-- CreateTable
CREATE TABLE "CatalogExercise" (
    "id" SERIAL NOT NULL,
    "name" CITEXT NOT NULL,
    "unit" "ExerciseUnit" NOT NULL,
    "weightPerSide" BOOLEAN NOT NULL DEFAULT false,
    "isBodyweight" BOOLEAN NOT NULL,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CatalogExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutSession" (
    "id" SERIAL NOT NULL,
    "athleteId" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "WorkoutSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutExerciseEntry" (
    "id" SERIAL NOT NULL,
    "workoutId" INTEGER NOT NULL,
    "exerciseId" INTEGER NOT NULL,
    "isWarmup" BOOLEAN NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "WorkoutExerciseEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutSet" (
    "exerciseEntryId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "weightKg" DECIMAL(10,1),

    CONSTRAINT "WorkoutSet_pkey" PRIMARY KEY ("exerciseEntryId","position")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_normalizedEmail_key" ON "Account"("normalizedEmail");

-- CreateIndex
CREATE UNIQUE INDEX "EmailLink_tokenHash_key" ON "EmailLink"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogExercise_active_name_key" ON "CatalogExercise"("name") WHERE ("isArchived" = false);

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutSession_athleteId_date_key" ON "WorkoutSession"("athleteId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutExerciseEntry_workoutId_isWarmup_exerciseId_key" ON "WorkoutExerciseEntry"("workoutId", "isWarmup", "exerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutExerciseEntry_workoutId_isWarmup_position_key" ON "WorkoutExerciseEntry"("workoutId", "isWarmup", "position");

-- AddForeignKey
ALTER TABLE "LoginAttemptState" ADD CONSTRAINT "LoginAttemptState_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailLink" ADD CONSTRAINT "EmailLink_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutSession" ADD CONSTRAINT "WorkoutSession_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutExerciseEntry" ADD CONSTRAINT "WorkoutExerciseEntry_workoutId_fkey" FOREIGN KEY ("workoutId") REFERENCES "WorkoutSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutExerciseEntry" ADD CONSTRAINT "WorkoutExerciseEntry_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "CatalogExercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutSet" ADD CONSTRAINT "WorkoutSet_exerciseEntryId_fkey" FOREIGN KEY ("exerciseEntryId") REFERENCES "WorkoutExerciseEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
