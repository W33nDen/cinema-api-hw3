import { ApiProperty } from '@nestjs/swagger';

export class Film {
  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    format: 'objectId',
    description: 'Ідентифікатор фільму (генерує сервер)',
  })
  id!: string;
  @ApiProperty({ example: 'Тіні забутих предків', description: 'Назва' })
  title!: string;
  @ApiProperty({ example: 97, description: 'Тривалість, хвилин' })
  durationMinutes!: number;
  @ApiProperty({ example: 1965, description: 'Рік виходу' })
  releaseYear!: number;
}
