import { ApiProperty } from '@nestjs/swagger';
import {
  IsISO8601,
  IsInt,
  IsPositive,
  IsString,
  Matches,
} from 'class-validator';
export class CreateShowingDto {
  @ApiProperty({ format: 'objectId' })
  @IsString()
  @Matches(/^[a-fA-F0-9]{24}$/)
  filmId!: string;
  @ApiProperty({ format: 'objectId' })
  @IsString()
  @Matches(/^[a-fA-F0-9]{24}$/)
  hallId!: string;
  @ApiProperty({ example: '2030-01-15T18:00:00Z' })
  @IsISO8601({ strict: true, strictSeparator: true })
  startsAt!: string;
  @ApiProperty({ example: 12500, minimum: 1 })
  @IsInt()
  @IsPositive()
  price!: number;
}
