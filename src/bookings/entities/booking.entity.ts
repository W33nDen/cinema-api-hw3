import { ApiProperty } from '@nestjs/swagger';
import { SeatDto } from '../dto/seat.dto';
export class Booking {
  @ApiProperty({ format: 'objectId' }) id!: string;
  @ApiProperty({ format: 'objectId' }) showingId!: string;
  @ApiProperty({ type: [SeatDto] }) seats!: SeatDto[];
  @ApiProperty() totalPrice!: number;
  @ApiProperty() createdAt!: string;
}
export class SeatStatus extends SeatDto {
  @ApiProperty() isBooked!: boolean;
}
