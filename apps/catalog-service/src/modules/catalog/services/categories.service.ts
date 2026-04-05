import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Category, CategoryDocument } from '../schemas/category.schema';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function toDto(doc: CategoryDocument) {
  const obj = doc.toObject();
  return {
    id: (doc._id as Types.ObjectId).toHexString(),
    name: obj.name,
    slug: obj.slug,
    description: obj.description,
    image: obj.image,
    parentId: obj.parentId ? (obj.parentId as Types.ObjectId).toString() : null,
    ancestors: (obj.ancestors ?? []).map((a: any) => ({
      id: a._id.toString(),
      name: a.name,
      slug: a.slug,
    })),
    level: obj.level,
    status: obj.status,
    sortOrder: obj.sortOrder,
  };
}

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private readonly model: Model<CategoryDocument>,
  ) {}

  /** Flat list of all active categories ordered by level + sortOrder */
  async findAll() {
    const docs = await this.model
      .find({ status: true })
      .sort({ level: 1, sortOrder: 1, name: 1 })
      .lean();
    return docs.map((d) => ({
      id: d._id.toString(),
      name: d.name,
      slug: d.slug,
      description: d.description,
      image: d.image ?? null,
      parentId: d.parentId ? d.parentId.toString() : null,
      ancestors: (d.ancestors ?? []).map((a: any) => ({
        id: a._id.toString(),
        name: a.name,
        slug: a.slug,
      })),
      level: d.level,
      status: d.status,
      sortOrder: d.sortOrder,
    }));
  }

  /** Nested tree structure (root → children → grandchildren) */
  async findTree() {
    const all = await this.findAll();
    const map = new Map(all.map((c) => [c.id, { ...c, children: [] as any[] }]));
    const roots: any[] = [];
    for (const cat of map.values()) {
      if (cat.parentId && map.has(cat.parentId)) {
        map.get(cat.parentId)!.children.push(cat);
      } else {
        roots.push(cat);
      }
    }
    return roots;
  }

  async findById(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Category not found');
    const doc = await this.model.findById(id);
    if (!doc) throw new NotFoundException('Category not found');
    return toDto(doc);
  }

  /** Returns IDs of this category AND all its descendants (for hierarchical product filtering) */
  async findDescendantIds(id: string): Promise<string[]> {
    if (!Types.ObjectId.isValid(id)) return [id];
    const docs = await this.model
      .find({
        $or: [
          { _id: new Types.ObjectId(id) },
          { 'ancestors._id': new Types.ObjectId(id) },
        ],
      })
      .select('_id')
      .lean();
    return docs.map((d) => d._id.toString());
  }

  async create(dto: {
    name: string;
    parentId?: string | null;
    description?: string;
    image?: string | null;
    sortOrder?: number;
  }) {
    const slug = slugify(dto.name);
    const exists = await this.model.findOne({ slug });
    if (exists) throw new ConflictException('Category with this name already exists');

    let level = 0;
    let ancestors: { _id: Types.ObjectId; name: string; slug: string }[] = [];

    if (dto.parentId) {
      const parent = await this.model.findById(dto.parentId);
      if (!parent) throw new NotFoundException('Parent category not found');
      level = parent.level + 1;
      ancestors = [
        ...parent.ancestors,
        { _id: parent._id as Types.ObjectId, name: parent.name, slug: parent.slug },
      ];
    }

    const doc = await this.model.create({
      name: dto.name,
      slug,
      description: dto.description ?? '',
      image: dto.image ?? null,
      parentId: dto.parentId ? new Types.ObjectId(dto.parentId) : null,
      ancestors,
      level,
      sortOrder: dto.sortOrder ?? 0,
    });
    return toDto(doc);
  }

  async update(
    id: string,
    dto: { name?: string; description?: string; image?: string | null; status?: boolean; sortOrder?: number },
  ) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Category not found');
    const doc = await this.model.findById(id);
    if (!doc) throw new NotFoundException('Category not found');

    if (dto.name && dto.name !== doc.name) {
      const newSlug = slugify(dto.name);
      const conflict = await this.model.findOne({ slug: newSlug, _id: { $ne: doc._id } });
      if (conflict) throw new ConflictException('Category with this name already exists');
      // Cascade name/slug update to descendant ancestors arrays
      await this.model.updateMany(
        { 'ancestors._id': doc._id },
        { $set: { 'ancestors.$[el].name': dto.name, 'ancestors.$[el].slug': newSlug } },
        { arrayFilters: [{ 'el._id': doc._id }] },
      );
      doc.name = dto.name;
      doc.slug = newSlug;
    }
    if (dto.description !== undefined) doc.description = dto.description;
    if (dto.image !== undefined) doc.image = dto.image;
    if (dto.status !== undefined) doc.status = dto.status;
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;

    await doc.save();
    return toDto(doc);
  }

  async remove(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Category not found');
    const doc = await this.model.findById(id);
    if (!doc) throw new NotFoundException('Category not found');
    const hasChildren = await this.model.exists({ parentId: doc._id });
    if (hasChildren) throw new ConflictException('Cannot delete a category that has subcategories. Delete subcategories first.');
    await doc.deleteOne();
  }

  /** Batch fetch categories by IDs — used by ProductsService to populate products */
  async findManyByIds(ids: string[]): Promise<Map<string, any>> {
    if (!ids.length) return new Map();
    const validIds = ids.filter((id) => Types.ObjectId.isValid(id));
    if (!validIds.length) return new Map();
    const docs = await this.model.find({ _id: { $in: validIds } }).lean();
    return new Map(
      docs.map((d) => [
        d._id.toString(),
        {
          id: d._id.toString(),
          name: d.name,
          slug: d.slug,
          image: d.image ?? null,
          level: d.level,
          parentId: d.parentId ? d.parentId.toString() : null,
          ancestors: (d.ancestors ?? []).map((a: any) => ({
            id: a._id.toString(),
            name: a.name,
            slug: a.slug,
          })),
        },
      ]),
    );
  }
}
