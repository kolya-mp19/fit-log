import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { badRequestSchema, validationErrorSchema } from '../../../app-http.js';
import {
  AdminGuard,
  adminCookie,
} from '../../admin-access/admin-access.module.js';
import { ExerciseCatalog } from '../application/exercise-catalog.js';
import {
  catalogExerciseSchema,
  createExerciseSchema,
  exerciseIdSchema,
} from '../validation/catalog-exercise.schema.js';

const nameTaken = 'EXERCISE_NAME_TAKEN';
const exerciseNotFound = { code: 'EXERCISE_NOT_FOUND' } as const;
const writeForbiddenResponse = {
  standardSchema: z.object({ code: z.literal('FORBIDDEN') }),
};

@ApiCookieAuth(adminCookie)
@UseGuards(AdminGuard)
@ApiUnauthorizedResponse({
  standardSchema: z.object({ code: z.literal('UNAUTHORIZED') }),
})
@ApiInternalServerErrorResponse({
  standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
})
@Controller('admin/exercises')
export class AdminExercisesController {
  constructor(private readonly catalog: ExerciseCatalog) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ standardSchema: z.array(catalogExerciseSchema) })
  list() {
    return this.catalog.list();
  }

  @Post()
  @Header('Cache-Control', 'no-store')
  @ApiCreatedResponse({ standardSchema: catalogExerciseSchema })
  @ApiBadRequestResponse({
    standardSchema: z.discriminatedUnion('code', [
      validationErrorSchema,
      badRequestSchema,
    ]),
  })
  @ApiForbiddenResponse(writeForbiddenResponse)
  @ApiConflictResponse({
    standardSchema: validationErrorSchema.extend({
      code: z.literal(nameTaken),
    }),
  })
  async create(
    @Body({ schema: createExerciseSchema })
    body: z.infer<typeof createExerciseSchema>,
  ) {
    const result = await this.catalog.create(body);
    if (result === 'invalid-weight') {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        fieldErrors: [{ path: ['weightPerSide'], code: 'BODYWEIGHT_PER_SIDE' }],
      });
    }
    if (result === 'name-taken') {
      throw new ConflictException({
        code: nameTaken,
        fieldErrors: [{ path: ['name'], code: nameTaken }],
      });
    }
    return result;
  }

  @Put(':exerciseId/archive')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ standardSchema: catalogExerciseSchema })
  @ApiBadRequestResponse({ standardSchema: validationErrorSchema })
  @ApiForbiddenResponse(writeForbiddenResponse)
  @ApiNotFoundResponse({
    standardSchema: z.object({ code: z.literal(exerciseNotFound.code) }),
  })
  async archive(
    @Param('exerciseId', { schema: exerciseIdSchema }) exerciseId: number,
  ) {
    const archived = await this.catalog.archive(exerciseId);
    if (!archived) throw new NotFoundException(exerciseNotFound);
    return archived;
  }
}
