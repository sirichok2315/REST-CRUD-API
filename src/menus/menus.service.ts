import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { Menu, menus } from './menus.data';

@Injectable()
export class MenusService {
  private items: Menu[] = [...menus];
  private nextId = 11;

  findAll(query: { page?: string; limit?: string; shop?: string; maxPrice?: string }) {
    const page = query.page === undefined ? 1 : Number(query.page);
    let limit = query.limit === undefined ? 10 : Number(query.limit);

    if (!Number.isInteger(page) || page < 1) throw new BadRequestException('page must be an integer >= 1');
    if (!Number.isInteger(limit) || limit < 1) throw new BadRequestException('limit must be an integer >= 1');
    if (limit > 50) limit = 50;

    let maxPrice: number | undefined;
    if (query.maxPrice !== undefined) {
      maxPrice = Number(query.maxPrice);
      if (query.maxPrice.trim() === '' || !Number.isInteger(maxPrice) || maxPrice < 0)
        throw new BadRequestException('maxPrice must be an integer >= 0');
    }

    const result = this.items.filter(
      (m) =>
        (query.shop === undefined || m.shop === query.shop) &&
        (maxPrice === undefined || m.price <= maxPrice),
    );

    return this.paginate(result, page, limit);
  }

  search(q?: string, page = 1, limit = 10) {
    const keyword = (q ?? '').toLowerCase();
    const result = this.items.filter(
      (m) => m.name.toLowerCase().includes(keyword) || m.shop.toLowerCase().includes(keyword),
    );
    return this.paginate(result, page, Math.min(limit, 50));
  }

  findOne(id: number) {
    const item = this.items.find((m) => m.id === id);
    if (!item) throw new NotFoundException('menu not found');
    return item;
  }

  create(dto: CreateMenuDto) {
    const item = { id: this.nextId++, ...dto } as Menu;
    this.items.push(item);
    return item;
  }

  update(id: number, dto: UpdateMenuDto) {
    const item = this.findOne(id);
    Object.assign(item, dto);
    return item;
  }

  remove(id: number) {
    const index = this.items.findIndex((m) => m.id === id);
    if (index === -1) throw new NotFoundException('menu not found');
    this.items.splice(index, 1);
  }

  private paginate(list: Menu[], page: number, limit: number) {
    const total = list.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    return { data: list.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }
}