import { ApiProperty } from '@nestjs/swagger';
import { Seat } from './seat.entity';

export class Hall {
  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    format: 'objectId',
    description: 'Ідентифікатор залу (генерує сервер)',
  })
  id!: string;
  @ApiProperty({ example: 'Зал 1', description: 'Назва (унікальна)' })
  name!: string;
  @ApiProperty({ example: 3, description: 'Кількість рядів' })
  rows!: number;
  @ApiProperty({ example: 5, description: 'Кількість місць у ряду' })
  seatsPerRow!: number;
}

export class HallWithSeats extends Hall {
  @ApiProperty({
    type: [Seat],
    description: 'Усі місця залу, rows × seatsPerRow елементів',
  })
  seats!: Seat[];
}
