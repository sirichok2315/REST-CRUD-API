import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { Booking, bookings, ROOMS } from './bookings.data';

const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

@Injectable()
export class BookingsService {
  private items: Booking[] = [...bookings];
  private nextId = 11;

  findAll(query: { page?: string; limit?: string; room?: string; date?: string }) {
    const page = query.page === undefined ? 1 : Number(query.page);
    let limit = query.limit === undefined ? 10 : Number(query.limit);

    if (!Number.isInteger(page) || page < 1) throw new BadRequestException('page must be an integer >= 1');
    if (!Number.isInteger(limit) || limit < 1) throw new BadRequestException('limit must be an integer >= 1');
    if (limit > 50) limit = 50;

    if (query.room !== undefined && !ROOMS.includes(query.room as any))
      throw new BadRequestException('invalid room');
    if (query.date !== undefined && !DATE_REGEX.test(query.date))
      throw new BadRequestException('date must be in YYYY-MM-DD format');

    const result = this.items.filter(
      (b) =>
        (query.room === undefined || b.room === query.room) &&
        (query.date === undefined || b.date === query.date),
    );

    return this.paginate(result, page, limit);
  }

  search(q?: string, page = 1, limit = 10) {
    const keyword = (q ?? '').toLowerCase();
    const result = this.items.filter((b) => b.bookedBy.toLowerCase().includes(keyword));
    return this.paginate(result, page, Math.min(limit, 50));
  }

  findOne(id: number) {
    const item = this.items.find((b) => b.id === id);
    if (!item) throw new NotFoundException('booking not found');
    return item;
  }

  create(dto: CreateBookingDto) {
    const item = { id: this.nextId++, ...dto } as Booking;
    this.items.push(item);
    return item;
  }

  update(id: number, dto: UpdateBookingDto) {
    const item = this.findOne(id);
    Object.assign(item, dto);
    return item;
  }

  remove(id: number) {
    const index = this.items.findIndex((b) => b.id === id);
    if (index === -1) throw new NotFoundException('booking not found');
    this.items.splice(index, 1);
  }

  private paginate(list: Booking[], page: number, limit: number) {
    const total = list.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    return { data: list.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }
}