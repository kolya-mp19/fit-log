import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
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
import { AthleteHttpAccess } from '../../../http/athlete-http-access.js';
import type { CompletionProblem } from '../domain/completion.js';
import { WorkoutNotCompletable } from '../domain/completion.js';
import { WorkoutCalendar } from '../application/workout-calendar.js';
import { InvalidExerciseAddition } from '../domain/section-additions.js';
import { InvalidSetChange } from '../domain/workout-sets.js';
import {
  completionBlockedSchema,
  completionFutureDateSchema,
  createWorkoutSchema,
  editWorkoutSchema,
  monthSchema,
  workoutDetailsSchema,
  workoutEditorSchema,
  workoutIdSchema,
  workoutSchema,
} from '../validation/workout.schema.js';

const missingWorkout = { code: 'WORKOUT_NOT_FOUND' } as const;
const missingWorkoutResponse = {
  standardSchema: z.object({ code: z.literal(missingWorkout.code) }),
};

const ownerChangedResponse = {
  standardSchema: z.object({ code: z.literal('DIARY_OWNER_CHANGED') }),
};

const writeForbiddenResponse = {
  standardSchema: z.object({
    code: z.enum(['FORBIDDEN', 'DIARY_OWNER_CHANGED']),
  }),
};

function completionError(problems: CompletionProblem[]) {
  const [problem] = problems;
  if (problem?.reason === 'FUTURE_DATE') {
    return new BadRequestException({ code: 'COMPLETION_FUTURE_DATE' });
  }

  return new BadRequestException({
    code: 'COMPLETION_BLOCKED',
    fieldErrors: problems.map((problem) => ({
      path: problem.reason === 'POSITIVE_WEIGHT_REQUIRED' ? ['main', problem.exerciseId, problem.setIndex] : ['main'],
      code: problem.reason,
    })),
  });
}

@ApiCookieAuth()
@ApiUnauthorizedResponse({
  standardSchema: z.object({ code: z.literal('UNAUTHORIZED') }),
})
@ApiBadRequestResponse({
  standardSchema: z.discriminatedUnion('code', [validationErrorSchema, badRequestSchema]),
})
@ApiInternalServerErrorResponse({
  standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
})
@Controller('athletes/:athleteId/workouts')
export class WorkoutsController {
  constructor(
    private readonly calendar: WorkoutCalendar,
    private readonly access: AthleteHttpAccess,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ standardSchema: z.array(workoutSchema) })
  @ApiForbiddenResponse(ownerChangedResponse)
  async list(
    @Param('athleteId') athleteId: string,
    @Headers('cookie') cookies: string | undefined,
    @Query('month', { schema: monthSchema }) month: string,
  ) {
    const ownerId = await this.access.requireDiaryOwner(cookies, athleteId);

    return this.calendar.listMonth(ownerId, month);
  }

  @Post()
  @Header('Cache-Control', 'no-store')
  @ApiCreatedResponse({ standardSchema: workoutSchema })
  @ApiConflictResponse({
    standardSchema: z.object({ code: z.literal('WORKOUT_DATE_OCCUPIED') }),
  })
  @ApiForbiddenResponse(writeForbiddenResponse)
  async create(
    @Param('athleteId') athleteId: string,
    @Headers('cookie') cookies: string | undefined,
    @Headers('origin') origin: string | undefined,
    @Body({ schema: createWorkoutSchema })
    body: z.infer<typeof createWorkoutSchema>,
  ) {
    this.access.verifyOrigin(origin);
    const ownerId = await this.access.requireDiaryOwner(cookies, athleteId);

    const workout = await this.calendar.create(ownerId, body);

    if (!workout) {
      throw new ConflictException({ code: 'WORKOUT_DATE_OCCUPIED' });
    }

    return workout;
  }

  @Get(':workoutId')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ standardSchema: workoutEditorSchema })
  @ApiForbiddenResponse(ownerChangedResponse)
  @ApiNotFoundResponse(missingWorkoutResponse)
  async open(
    @Param('athleteId') athleteId: string,
    @Param('workoutId', { schema: workoutIdSchema }) workoutId: number,
    @Headers('cookie') cookies: string | undefined,
  ) {
    const ownerId = await this.access.requireDiaryOwner(cookies, athleteId);

    const workout = await this.calendar.findOwned(ownerId, workoutId);

    if (!workout) {
      throw new NotFoundException(missingWorkout);
    }

    return workout;
  }

  @Patch(':workoutId')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ standardSchema: workoutDetailsSchema })
  @ApiForbiddenResponse(writeForbiddenResponse)
  @ApiNotFoundResponse(missingWorkoutResponse)
  async edit(
    @Param('athleteId') athleteId: string,
    @Param('workoutId', { schema: workoutIdSchema }) workoutId: number,
    @Headers('cookie') cookies: string | undefined,
    @Headers('origin') origin: string | undefined,
    @Body({ schema: editWorkoutSchema })
    body: z.infer<typeof editWorkoutSchema>,
  ) {
    this.access.verifyOrigin(origin);
    const ownerId = await this.access.requireDiaryOwner(cookies, athleteId);

    try {
      const result = await this.calendar.edit(ownerId, workoutId, body);

      if (!result) {
        throw new NotFoundException(missingWorkout);
      }

      return result;
    } catch (error) {
      if (error instanceof InvalidSetChange) {
        const field = error.setIndex === undefined ? ['exerciseId'] : ['sets', error.setIndex, 'weightKg'];
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          fieldErrors: [{ path: ['setChanges', error.changeIndex, ...field], code: error.reason }],
        });
      }

      if (error instanceof InvalidExerciseAddition) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          fieldErrors: [{ path: ['addedExercises', error.section, error.index], code: error.reason }],
        });
      }

      throw error;
    }
  }

  @Post(':workoutId/complete')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: workoutDetailsSchema })
  @ApiBadRequestResponse({
    standardSchema: z.discriminatedUnion('code', [
      validationErrorSchema,
      badRequestSchema,
      completionFutureDateSchema,
      completionBlockedSchema,
    ]),
  })
  @ApiForbiddenResponse(writeForbiddenResponse)
  @ApiNotFoundResponse(missingWorkoutResponse)
  @ApiInternalServerErrorResponse({
    standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
  })
  async complete(
    @Param('athleteId') athleteId: string,
    @Param('workoutId', { schema: workoutIdSchema }) workoutId: number,
    @Headers('cookie') cookies: string | undefined,
    @Headers('origin') origin: string | undefined,
  ) {
    this.access.verifyOrigin(origin);
    const ownerId = await this.access.requireDiaryOwner(cookies, athleteId);

    try {
      const workout = await this.calendar.complete(ownerId, workoutId);

      if (!workout) {
        throw new NotFoundException(missingWorkout);
      }

      return workout;
    } catch (error) {
      if (error instanceof WorkoutNotCompletable) {
        throw completionError(error.problems);
      }

      throw error;
    }
  }
}
