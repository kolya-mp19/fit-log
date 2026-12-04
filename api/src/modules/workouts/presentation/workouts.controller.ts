import {
  Body,
  ConflictException,
  Controller,
  Get,
  Header,
  Headers,
  Param,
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
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { badRequestSchema, validationErrorSchema } from '../../../app-http.js';
import { AthleteHttpAccess } from '../../../http/athlete-http-access.js';
import { WorkoutCalendar } from '../application/workout-calendar.js';
import {
  createWorkoutSchema,
  monthSchema,
  workoutSchema,
} from '../validation/workout.schema.js';

@ApiCookieAuth()
@ApiUnauthorizedResponse({
  standardSchema: z.object({ code: z.literal('UNAUTHORIZED') }),
})
@ApiBadRequestResponse({
  standardSchema: z.discriminatedUnion('code', [
    validationErrorSchema,
    badRequestSchema,
  ]),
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
  @ApiForbiddenResponse({
    standardSchema: z.object({ code: z.literal('DIARY_OWNER_CHANGED') }),
  })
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
  @ApiForbiddenResponse({
    standardSchema: z.object({
      code: z.enum(['FORBIDDEN', 'DIARY_OWNER_CHANGED']),
    }),
  })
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
    if (!workout)
      throw new ConflictException({ code: 'WORKOUT_DATE_OCCUPIED' });
    return workout;
  }
}
