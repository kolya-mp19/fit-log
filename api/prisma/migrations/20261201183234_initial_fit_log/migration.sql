BEGIN;

-- CreateEnum
CREATE TYPE "TokenPurpose" AS ENUM ('REGISTRATION', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "WeightMode" AS ENUM ('TOTAL', 'PER_SIDE');

-- CreateTable
CREATE TABLE "Account" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "emailConfirmedAt" TIMESTAMPTZ(3),
    "passwordVersion" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoginAttemptState" (
    "accountId" UUID NOT NULL,
    "failedAttempts" INTEGER NOT NULL,
    "windowStartedAt" TIMESTAMPTZ(3) NOT NULL,
    "lockedAt" TIMESTAMPTZ(3),

    CONSTRAINT "LoginAttemptState_pkey" PRIMARY KEY ("accountId")
);

-- CreateTable
CREATE TABLE "AccountToken" (
    "accountId" UUID NOT NULL,
    "purpose" "TokenPurpose" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),

    CONSTRAINT "AccountToken_pkey" PRIMARY KEY ("accountId","purpose")
);

-- CreateTable
CREATE TABLE "Exercise" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "weightMode" "WeightMode" NOT NULL,
    "isBodyweight" BOOLEAN NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Exercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Workout" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Workout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarmupExercise" (
    "id" UUID NOT NULL,
    "workoutId" UUID NOT NULL,
    "exerciseId" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "WarmupExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarmupSet" (
    "id" UUID NOT NULL,
    "warmupExerciseId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "reps" INTEGER,
    "durationSeconds" INTEGER,
    "weightKg" DECIMAL(6,1),

    CONSTRAINT "WarmupSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MainExercise" (
    "id" UUID NOT NULL,
    "workoutId" UUID NOT NULL,
    "exerciseId" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "MainExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MainSet" (
    "id" UUID NOT NULL,
    "mainExerciseId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "weightKg" DECIMAL(6,1),

    CONSTRAINT "MainSet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_email_key" ON "Account"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AccountToken_tokenHash_key" ON "AccountToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Workout_accountId_date_key" ON "Workout"("accountId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "WarmupExercise_workoutId_exerciseId_key" ON "WarmupExercise"("workoutId", "exerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "WarmupExercise_workoutId_position_key" ON "WarmupExercise"("workoutId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "WarmupSet_warmupExerciseId_position_key" ON "WarmupSet"("warmupExerciseId", "position");

-- CreateIndex
CREATE INDEX "MainExercise_exerciseId_idx" ON "MainExercise"("exerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "MainExercise_workoutId_exerciseId_key" ON "MainExercise"("workoutId", "exerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "MainExercise_workoutId_position_key" ON "MainExercise"("workoutId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "MainSet_mainExerciseId_position_key" ON "MainSet"("mainExerciseId", "position");

-- AddForeignKey
ALTER TABLE "LoginAttemptState" ADD CONSTRAINT "LoginAttemptState_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountToken" ADD CONSTRAINT "AccountToken_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workout" ADD CONSTRAINT "Workout_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupExercise" ADD CONSTRAINT "WarmupExercise_workoutId_fkey" FOREIGN KEY ("workoutId") REFERENCES "Workout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupExercise" ADD CONSTRAINT "WarmupExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupSet" ADD CONSTRAINT "WarmupSet_warmupExerciseId_fkey" FOREIGN KEY ("warmupExerciseId") REFERENCES "WarmupExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MainExercise" ADD CONSTRAINT "MainExercise_workoutId_fkey" FOREIGN KEY ("workoutId") REFERENCES "Workout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MainExercise" ADD CONSTRAINT "MainExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MainSet" ADD CONSTRAINT "MainSet_mainExerciseId_fkey" FOREIGN KEY ("mainExerciseId") REFERENCES "MainExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Match String.trim() in the API, including tabs and non-breaking spaces.
CREATE FUNCTION fit_log_trim(value text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    RETURN btrim(value, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF');

-- Only canonical addresses are persisted; sign-in and mail delivery use the same key.
ALTER TABLE "Account" ADD CONSTRAINT "Account_email_canonical"
    CHECK ("email" = lower(fit_log_trim("email") COLLATE "pg_c_utf8") AND strpos(split_part("email", '@', 1), '+') = 0);

-- Archived exercises keep their identities while releasing their display names.
CREATE UNIQUE INDEX "Exercise_active_name_key"
    ON "Exercise" (lower(fit_log_trim("name") COLLATE "pg_c_utf8"))
    WHERE "archivedAt" IS NULL;

ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_name_not_blank" CHECK (fit_log_trim("name") <> '');
ALTER TABLE "Workout" ADD CONSTRAINT "Workout_name_not_blank" CHECK (fit_log_trim("name") <> '');

ALTER TABLE "WarmupSet"
    ADD CONSTRAINT "WarmupSet_one_measure" CHECK (num_nonnulls("reps", "durationSeconds") = 1),
    ADD CONSTRAINT "WarmupSet_reps_nonnegative" CHECK ("reps" >= 0),
    ADD CONSTRAINT "WarmupSet_duration_nonnegative" CHECK ("durationSeconds" >= 0),
    ADD CONSTRAINT "WarmupSet_weight_valid" CHECK ("weightKg" >= 0 AND "weightKg" <> 'NaN');

ALTER TABLE "MainSet"
    ADD CONSTRAINT "MainSet_reps_nonnegative" CHECK ("reps" >= 0),
    ADD CONSTRAINT "MainSet_weight_valid" CHECK ("weightKg" >= 0 AND "weightKg" <> 'NaN');

COMMIT;
