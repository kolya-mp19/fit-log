BEGIN;

CREATE TABLE "adminjs_probe" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "adminjs_probe_pkey" PRIMARY KEY ("id")
);

INSERT INTO "adminjs_probe" ("id", "name") VALUES (1, 'Проверочная запись');

COMMIT;
