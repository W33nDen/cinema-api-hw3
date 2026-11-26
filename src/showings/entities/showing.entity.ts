import { ApiProperty } from '@nestjs/swagger';
export class ShowingView {
  @ApiProperty({ format: 'objectId' }) id!: string;
  @ApiProperty() filmTitle!: string;
  @ApiProperty() hallName!: string;
  @ApiProperty() startsAt!: string;
  @ApiProperty() price!: number;
}
export class SeatStatus {
  @ApiProperty() row!: number;
  @ApiProperty() seat!: number;
  @ApiProperty() isBooked!: boolean;
}
