import { basename, dirname, resolve } from 'node:path';
import express from 'express';
import { PrismaService } from '../db/prisma.service.js';

const inaccessible = { isAccessible: false, isVisible: false };

export async function mountAdmin(app) {
  // Express 5 does not serve files under AdminJS's default .adminjs directory.
  process.env.ADMIN_JS_TMP_DIR ??= 'dist/adminjs';

  const [
    { default: AdminJS, Router: AdminRouter },
    { default: AdminJSExpress },
    { Database, Resource, getModelByName },
  ] = await Promise.all([
    import('adminjs'),
    import('@adminjs/express'),
    import('@adminjs/prisma'),
  ]);

  AdminJS.registerAdapter({ Database, Resource });
  const admin = new AdminJS({
    rootPath: '/admin',
    branding: { companyName: 'Fit Log', withMadeWithLove: false, logo: false },
    locale: {
      language: 'ru',
      availableLanguages: ['ru'],
      translations: {
        ru: {
          actions: { list: 'Список', show: 'Карточка' },
          buttons: { filter: 'Фильтр', resetFilter: 'Сбросить', applyChanges: 'Применить' },
          labels: { navigation: 'Разделы', dashboard: 'Панель', filters: 'Фильтры' },
          messages: {
            noRecords: 'Записей нет',
            noRecordsInResource: 'В списке пока нет записей',
            forbiddenError: 'Действие недоступно',
          },
          resources: {
            AdminJsProbe: {
              labels: { AdminJsProbe: 'Проверочные записи' },
              properties: { id: 'ID', name: 'Название' },
            },
          },
        },
      },
    },
    resources: [
      {
        resource: { model: getModelByName('AdminJsProbe'), client: app.get(PrismaService) },
        options: {
          navigation: null,
          listProperties: ['name'],
          showProperties: ['id', 'name'],
          actions: {
            new: inaccessible,
            edit: inaccessible,
            delete: inaccessible,
            bulkDelete: inaccessible,
          },
        },
      },
    ],
  });

  const router = express.Router();
  // Resolve known assets relative to their parent, even under pnpm's hidden .pnpm directory.
  for (const asset of AdminRouter.assets) {
    const file = resolve(asset.src);
    router.get(asset.path, (_request, response) => {
      response.sendFile(basename(file), { root: dirname(file) });
    });
  }

  app.getHttpAdapter().get(admin.options.rootPath, (_request, response) => {
    response.redirect(`${admin.options.rootPath}/resources/AdminJsProbe`);
  });
  app.use(admin.options.rootPath, AdminJSExpress.buildRouter(admin, router));
}
