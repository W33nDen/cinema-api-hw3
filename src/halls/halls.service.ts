import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateHallDto } from './dto/create-hall.dto';
import { Hall, HallWithSeats } from './entities/hall.entity';
import { Seat } from './entities/seat.entity';
import {
  Hall as HallDocumentClass,
  HallDocument,
} from '../schemas/hall.schema';
import { Showing, ShowingDocument } from '../schemas/showing.schema';

@Injectable()
export class HallsService implements OnModuleInit {
  constructor(
    @InjectModel(HallDocumentClass.name)
    private readonly halls: Model<HallDocument>,
    @InjectModel(Showing.name)
    private readonly showings: Model<ShowingDocument>,
  ) {}

  private toHall(doc: HallDocument): Hall {
    return {
      id: doc._id.toString(),
      name: doc.name,
      rows: doc.rows,
      seatsPerRow: doc.seatsPerRow,
    };
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.halls.collection.dropIndex('nameNormalized_1');
    } catch (error) {
      const code = (error as { code?: number }).code;
      if (code !== 27 && code !== 26) throw error;
    }
  }

  async create(dto: CreateHallDto): Promise<Hall> {
    try {
      const document = await this.halls.create(dto);
      return this.toHall(document);
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException(`Зал з назвою "${dto.name}" вже існує`);
      throw error;
    }
  }

  async findAll(): Promise<Hall[]> {
    const docs = await this.halls.find().sort({ name: 1, _id: 1 }).exec();
    return docs.map((doc) => this.toHall(doc));
  }

  async findById(id: string): Promise<Hall | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await this.halls.findById(id).exec();
    return doc ? this.toHall(doc) : null;
  }

  async findOne(id: string): Promise<Hall> {
    const hall = await this.findById(id);
    if (!hall) throw new NotFoundException(`Зал з id ${id} не знайдено`);
    return hall;
  }

  async findOneWithSeats(id: string): Promise<HallWithSeats> {
    const hall = await this.findOne(id);
    return { ...hall, seats: this.getSeats(hall) };
  }

  getSeats(hall: Pick<Hall, 'rows' | 'seatsPerRow'>): Seat[] {
    const seats: Seat[] = [];
    for (let row = 1; row <= hall.rows; row++)
      for (let seat = 1; seat <= hall.seatsPerRow; seat++)
        seats.push({ row, seat });
    return seats;
  }

  hasSeat(hall: Pick<Hall, 'rows' | 'seatsPerRow'>, seat: Seat): boolean {
    return (
      seat.row >= 1 &&
      seat.row <= hall.rows &&
      seat.seat >= 1 &&
      seat.seat <= hall.seatsPerRow
    );
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    if (await this.showings.exists({ hall: new Types.ObjectId(id) }))
      throw new ConflictException(
        `Зал з id ${id} не можна видалити: у ньому є сеанси`,
      );
    await this.halls.findByIdAndDelete(id).exec();
  }
}
