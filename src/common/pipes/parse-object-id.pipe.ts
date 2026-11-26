import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Types } from 'mongoose';

/** Rejects malformed Mongo ObjectIds before they reach a model query. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!/^[a-f\d]{24}$/i.test(value) || !Types.ObjectId.isValid(value)) {
      throw new BadRequestException('Параметр id має бути коректним ObjectId');
    }
    return value;
  }
}

export const parseObjectIdPipe = new ParseObjectIdPipe();
