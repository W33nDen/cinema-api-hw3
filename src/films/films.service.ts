import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateFilmDto } from './dto/create-film.dto';
import { UpdateFilmDto } from './dto/update-film.dto';
import { Film } from './entities/film.entity';
import {
  Film as FilmDocumentClass,
  FilmDocument,
} from '../schemas/film.schema';
import { Showing, ShowingDocument } from '../schemas/showing.schema';

@Injectable()
export class FilmsService {
  private readonly logger = new Logger(FilmsService.name);
  constructor(
    @InjectModel(FilmDocumentClass.name)
    private readonly films: Model<FilmDocument>,
    @InjectModel(Showing.name)
    private readonly showings: Model<ShowingDocument>,
  ) {}

  private toFilm(doc: FilmDocument): Film {
    return {
      id: doc._id.toString(),
      title: doc.title,
      durationMinutes: doc.durationMinutes,
      releaseYear: doc.releaseYear,
    };
  }

  async create(dto: CreateFilmDto): Promise<Film> {
    const film = await this.films.create(dto);
    this.logger.log(`Створено фільм ${String(film._id)}`);
    return this.toFilm(film);
  }

  async findAll(): Promise<Film[]> {
    const docs = await this.films.find().sort({ title: 1, _id: 1 }).exec();
    return docs.map((doc) => this.toFilm(doc));
  }

  async findById(id: string): Promise<Film | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await this.films.findById(id).exec();
    return doc ? this.toFilm(doc) : null;
  }

  async findOne(id: string): Promise<Film> {
    const film = await this.findById(id);
    if (!film) throw new NotFoundException(`Фільм з id ${id} не знайдено`);
    return film;
  }

  async update(id: string, dto: UpdateFilmDto): Promise<Film> {
    const doc = await this.films
      .findByIdAndUpdate(id, dto, { new: true, runValidators: true })
      .exec();
    if (!doc) throw new NotFoundException(`Фільм з id ${id} не знайдено`);
    return this.toFilm(doc);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    if (await this.showings.exists({ film: new Types.ObjectId(id) })) {
      throw new ConflictException(
        `Фільм з id ${id} не можна видалити: на нього є сеанси`,
      );
    }
    await this.films.findByIdAndDelete(id).exec();
  }
}
