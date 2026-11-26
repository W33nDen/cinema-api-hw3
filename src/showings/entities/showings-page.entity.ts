import { ApiProperty } from '@nestjs/swagger';
import { ShowingView } from './showing.entity';
export class ShowingsPage {
  @ApiProperty({ type: [ShowingView] }) items!: ShowingView[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}
