import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';
export class SeatDto {
  @ApiProperty({ minimum: 1 }) @IsInt() @IsPositive() row!: number;
  @ApiProperty({ minimum: 1 }) @IsInt() @IsPositive() seat!: number;
}
