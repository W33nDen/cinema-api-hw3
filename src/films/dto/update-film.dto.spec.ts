import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateFilmDto } from './update-film.dto';

describe('UpdateFilmDto', () => {
  it.each([
    ['title', { title: null }],
    ['durationMinutes', { durationMinutes: null }],
    ['releaseYear', { releaseYear: null }],
  ])('rejects explicit null for %s', async (_field, payload) => {
    const dto = plainToInstance(
      UpdateFilmDto,
      payload as unknown as Partial<UpdateFilmDto>,
    );

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('allows omitted fields and validates a valid partial update', async () => {
    const emptyDto = plainToInstance(UpdateFilmDto, {});
    const validDto = plainToInstance(UpdateFilmDto, { title: 'Updated title' });

    expect(await validate(emptyDto)).toEqual([]);
    expect(await validate(validDto)).toEqual([]);
  });
});
