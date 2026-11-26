import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { Booking, SeatStatus } from './entities/booking.entity';
@ApiTags('bookings')
@Controller()
export class BookingsController {
  constructor(private readonly service: BookingsService) {}
  @Get('bookings')
  @ApiOperation({ summary: 'Усі бронювання' })
  @ApiOkResponse({ type: [Booking] })
  findAll(): Promise<Booking[]> {
    return this.service.findAll();
  }
  @Get('showings/:id/seats')
  @ApiTags('showings')
  @ApiOperation({ summary: 'Схема місць сеансу' })
  @ApiParam({ name: 'id', format: 'objectId' })
  @ApiOkResponse({ type: [SeatStatus] })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  seats(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.getSeatMap(id);
  }
  @Post('showings/:id/bookings')
  @ApiOperation({ summary: 'Забронювати місця' })
  @ApiParam({ name: 'id', format: 'objectId' })
  @ApiCreatedResponse({ type: Booking })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  create(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: CreateBookingDto,
  ): Promise<Booking> {
    return this.service.create(id, dto);
  }
  @Get('showings/:id/bookings')
  @ApiOperation({ summary: 'Бронювання сеансу' })
  @ApiParam({ name: 'id', format: 'objectId' })
  @ApiOkResponse({ type: [Booking] })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  byShowing(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.findByShowing(id);
  }
  @Delete('bookings/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Скасувати бронювання' })
  @ApiParam({ name: 'id', format: 'objectId' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
