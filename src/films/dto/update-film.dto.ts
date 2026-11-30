import { PartialType } from '@nestjs/swagger';
import { CreateFilmDto } from './create-film.dto';

/** Any subset of the film fields; null is validated, only undefined is skipped. */
export class UpdateFilmDto extends PartialType(CreateFilmDto, {
  skipNullProperties: false,
}) {}
