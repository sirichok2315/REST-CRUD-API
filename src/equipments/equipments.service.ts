import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';
import { Equipment, EQUIPMENT_STATUSES, EQUIPMENT_TYPES, equipments } from './equipments.data';

@Injectable()
export class EquipmentsService {
  private items: Equipment[] = [...equipments];
  private nextId = 11;

  findAll(query: { page?: string; limit?: string; type?: string; status?: string }) {
    let page = query.page === undefined ? 1 : Number(query.page);
    let limit = query.limit === undefined ? 10 : Number(query.limit);

    if (!Number.isInteger(page) || page < 1) throw new BadRequestException('page must be an integer >= 1');
    if (!Number.isInteger(limit) || limit < 1) throw new BadRequestException('limit must be an integer >= 1');
    if (limit > 50) limit = 50; // เพดาน 50

    // ตรวจค่าตัวกรอง: ถ้าไม่อยู่ในรายการต้องคืน 400
    if (query.type !== undefined && !EQUIPMENT_TYPES.includes(query.type as any))
      throw new BadRequestException('invalid type');
    if (query.status !== undefined && !EQUIPMENT_STATUSES.includes(query.status as any))
      throw new BadRequestException('invalid status');

    // กรองได้ทั้ง type และ status พร้อมกัน (AND)
    let result = this.items.filter(
      (e) =>
        (query.type === undefined || e.type === query.type) &&
        (query.status === undefined || e.status === query.status),
    );

    return this.paginate(result, page, limit);
  }

  search(q?: string, page = 1, limit = 10) {
    const keyword = (q ?? '').toLowerCase();
    const result = this.items.filter((e) => e.name.toLowerCase().includes(keyword));
    return this.paginate(result, page, Math.min(limit, 50));
  }

  findOne(id: number) {
    const item = this.items.find((e) => e.id === id);
    if (!item) throw new NotFoundException('equipment not found');
    return item;
  }

  create(dto: CreateEquipmentDto) {
    const item = { id: this.nextId++, ...dto } as Equipment;
    this.items.push(item);
    return item;
  }

  update(id: number, dto: UpdateEquipmentDto) {
    const item = this.findOne(id);
    Object.assign(item, dto);
    return item;
  }

  remove(id: number) {
    const index = this.items.findIndex((e) => e.id === id);
    if (index === -1) throw new NotFoundException('equipment not found');
    this.items.splice(index, 1);
  }

  private paginate(list: Equipment[], page: number, limit: number) {
    const total = list.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    return {
      data: list.slice(start, start + limit),
      meta: { page, limit, total, totalPages },
    };
  }
}