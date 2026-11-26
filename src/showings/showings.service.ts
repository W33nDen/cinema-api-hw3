import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, Types } from 'mongoose';
import { CreateShowingDto } from './dto/create-showing.dto';
import { FindShowingsQueryDto } from './dto/find-showings-query.dto';
import { ShowingView, SeatStatus } from './entities/showing.entity';
import { ShowingsPage } from './entities/showings-page.entity';
import { Film } from '../schemas/film.schema';
import { Hall } from '../schemas/hall.schema';
import { Showing, ShowingSeat } from '../schemas/showing.schema';

type ShowingFilter = QueryFilter<Showing>;
type ShowingLean = Showing & { _id: Types.ObjectId };
type PopulatedShowing = Omit<Showing, 'film' | 'hall'> & {
  _id: Types.ObjectId;
  film: { title: string };
  hall: { name: string };
};
type ShowingViewRow = Pick<Showing, 'startsAt' | 'price'> & {
  _id: Types.ObjectId;
};
@Injectable()
export class ShowingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
    @InjectModel(Film.name) private readonly films: Model<Film>,
    @InjectModel(Hall.name) private readonly halls: Model<Hall>,
  ) {}
  async create(dto: CreateShowingDto): Promise<ShowingView> {
    const film = await this.films.findById(dto.filmId).lean();
    const hall = await this.halls.findById(dto.hallId).lean();
    const starts = new Date(dto.startsAt);
    if (!film)
      throw new BadRequestException('Фільм з указаним filmId не знайдено');
    if (!hall)
      throw new BadRequestException('Зал з указаним hallId не знайдено');
    if (Number.isNaN(starts.getTime()) || starts.getTime() <= Date.now())
      throw new BadRequestException(
        'startsAt має бути коректною майбутньою датою',
      );
    if (!Number.isInteger(dto.price) || dto.price <= 0)
      throw new BadRequestException('price має бути додатним цілим числом');
    const seats = Array.from({ length: hall.rows }, (_, r) =>
      Array.from({ length: hall.seatsPerRow }, (_, s) => ({
        row: r + 1,
        seat: s + 1,
        bookingId: null,
      })),
    ).flat();
    const doc = await this.showings.create({
      film: film._id,
      hall: hall._id,
      startsAt: starts,
      price: dto.price,
      seats,
      bookings: [],
    });
    return this.view(doc, film.title, hall.name);
  }
  async findAll(q: FindShowingsQueryDto): Promise<ShowingsPage> {
    const filter: ShowingFilter = {};
    if (q.filmId) filter.film = new Types.ObjectId(q.filmId);
    if (q.date) {
      const from = new Date(`${q.date}T00:00:00.000Z`);
      filter.startsAt = {
        $gte: from,
        $lt: new Date(from.getTime() + 86400000),
      };
    }
    const total = await this.showings.countDocuments(filter);
    const rows = await this.showings
      .find(filter)
      .sort({ startsAt: q.sort === 'desc' ? -1 : 1, _id: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate<{ film: { title: string } }>('film', 'title')
      .populate<{ hall: { name: string } }>('hall', 'name')
      .lean<PopulatedShowing[]>();
    return {
      items: rows.map((r) => this.view(r, r.film.title, r.hall.name)),
      total,
      page: q.page,
      limit: q.limit,
    };
  }
  async findOneView(id: string): Promise<ShowingView> {
    const row = await this.showings
      .findById(id)
      .populate<{ film: { title: string } }>('film', 'title')
      .populate<{ hall: { name: string } }>('hall', 'name')
      .lean<PopulatedShowing>();
    if (!row) throw new NotFoundException('Сеанс не знайдено');
    return this.view(row, row.film.title, row.hall.name);
  }
  async findOneRaw(id: string): Promise<ShowingLean> {
    const row = await this.showings.findById(id).lean<ShowingLean>();
    if (!row) throw new NotFoundException('Сеанс не знайдено');
    return row;
  }
  async seats(id: string): Promise<SeatStatus[]> {
    const row = await this.findOneRaw(id);
    return row.seats.map((s: ShowingSeat) => ({
      row: s.row,
      seat: s.seat,
      isBooked: !!s.bookingId,
    }));
  }
  view(row: ShowingViewRow, filmTitle: string, hallName: string): ShowingView {
    return {
      id: String(row._id),
      filmTitle,
      hallName,
      startsAt: new Date(row.startsAt).toISOString(),
      price: row.price,
    };
  }
}
