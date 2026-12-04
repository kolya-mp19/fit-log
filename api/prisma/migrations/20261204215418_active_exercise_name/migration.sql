-- DropIndex
DROP INDEX "CatalogExercise_name_key";

-- CreateIndex
CREATE UNIQUE INDEX "CatalogExercise_active_name_key" ON "CatalogExercise"("name") WHERE ("isArchived" = false);
