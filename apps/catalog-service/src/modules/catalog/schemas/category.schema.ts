import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CategoryDocument = Category & Document;

export interface CategoryAncestor {
  _id: Types.ObjectId;
  name: string;
  slug: string;
}

@Schema({ timestamps: true, toJSON: { virtuals: true, versionKey: false } })
export class Category {
  @Prop({ required: true, trim: true, maxlength: 150 })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ type: String, default: '' })
  description: string;

  @Prop({ type: String, default: null })
  image: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Category', default: null })
  parentId: Types.ObjectId | null;

  @Prop({
    type: [{ _id: { type: Types.ObjectId }, name: String, slug: String }],
    default: [],
  })
  ancestors: CategoryAncestor[];

  /** 0 = root, 1 = sub-category, 2 = sub-sub-category */
  @Prop({ type: Number, default: 0, min: 0, max: 4 })
  level: number;

  @Prop({ type: Boolean, default: true })
  status: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder: number;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

// Add virtual `id` field (string form of _id)
CategorySchema.virtual('id').get(function (this: CategoryDocument) {
  return this._id.toHexString();
});
