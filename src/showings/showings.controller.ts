import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { CreateShowingDto } from './dto/create-showing.dto';
import { FindShowingsQueryDto } from './dto/find-showings-query.dto';
import { ShowingView } from './entities/showing.entity';
import { ShowingsPage } from './entities/showings-page.entity';
import { ShowingsService } from './showings.service';
@ApiTags('showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly service: ShowingsService) {}
  @Post()
  @ApiOperation({ summary: 'Запланувати сеанс' })
  @ApiCreatedResponse({ type: ShowingView })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  create(@Body() dto: CreateShowingDto): Promise<ShowingView> {
    return this.service.create(dto);
  }
  @Get()
  @ApiOperation({ summary: 'Розклад сеансів з фільтрами та пагінацією' })
  @ApiOkResponse({ type: ShowingsPage })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  findAll(@Query() q: FindShowingsQueryDto): Promise<ShowingsPage> {
    return this.service.findAll(q);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Сеанс за id' })
  @ApiParam({ name: 'id', format: 'objectId' })
  @ApiOkResponse({ type: ShowingView })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  findOne(@Param('id', ParseObjectIdPipe) id: string): Promise<ShowingView> {
    return this.service.findOneView(id);
  }
}
