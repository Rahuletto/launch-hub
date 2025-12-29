import { ProductData, ProductStatus, Report } from './api';

declare const fetch: typeof globalThis.fetch;
declare const console: typeof globalThis.console;

export class Product {
  public readonly id: string;
  public readonly title: string;
  public readonly description: string;
  public upvotes: number;
  public upvotedBy: string[];
  public readonly genre: string;
  public readonly tags: string[];
  public readonly readme: string;
  public readonly images: string[];
  public readonly link: string;
  public readonly logo: string;

  public readonly launchDate: string;
  public status: ProductStatus;
  public reports: Report[];
  public readonly reviewNotes: string;
  public readonly subredditId: string;
  public readonly subredditName: string;
  public readonly authorId: string;
  public readonly authorName: string;
  public readonly createdAt: string;
  public readonly updatedAt: string;

  private onUpdate: ((product: Product) => void) | undefined;

  constructor(data: ProductData, onUpdate?: (product: Product) => void) {
    this.id = data.id;
    this.title = data.title;
    this.description = data.description;
    this.upvotes = data.upvotes;
    this.upvotedBy = [...(data.upvotedBy || [])];
    this.genre = data.genre;
    this.tags = [...data.tags];
    this.readme = data.readme;
    this.images = [...data.images];
    this.link = data.link;
    this.logo = data.logo;

    this.launchDate = data.launchDate || '';
    this.status = data.status || 'launched';
    this.reports = [...(data.reports || [])];
    this.reviewNotes = data.reviewNotes || '';
    this.subredditId = data.subredditId;
    this.subredditName = data.subredditName;
    this.authorId = data.authorId;
    this.authorName = data.authorName;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    this.onUpdate = onUpdate;
  }

  hasUpvoted(userId: string): boolean {
    return this.upvotedBy.includes(userId);
  }

  async upvote(userId: string): Promise<boolean> {
    if (this.hasUpvoted(userId)) {
      return false;
    }

    const previousUpvotes = this.upvotes;
    const previousUpvotedBy = [...this.upvotedBy];

    this.upvotes += 1;
    this.upvotedBy.push(userId);
    this.onUpdate?.(this);

    try {
      const response = await fetch(`/api/products/${this.id}/upvote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        throw new Error('Failed to upvote');
      }

      const data = await response.json();
      this.upvotes = data.upvotes;
      this.upvotedBy = [...data.upvotedBy];
      this.onUpdate?.(this);
      return true;
    } catch (error) {
      this.upvotes = previousUpvotes;
      this.upvotedBy = previousUpvotedBy;
      this.onUpdate?.(this);
      
      return false;
    }
  }

  async removeUpvote(userId: string): Promise<boolean> {
    if (!this.hasUpvoted(userId)) {
      return false;
    }

    const previousUpvotes = this.upvotes;
    const previousUpvotedBy = [...this.upvotedBy];

    this.upvotes -= 1;
    this.upvotedBy = this.upvotedBy.filter((id) => id !== userId);
    this.onUpdate?.(this);

    try {
      const response = await fetch(
        `/api/products/${this.id}/upvote?userId=${encodeURIComponent(userId)}`,
        {
          method: 'DELETE',
        }
      );

      if (!response.ok) {
        throw new Error('Failed to remove upvote');
      }

      const data = await response.json();
      this.upvotes = data.upvotes;
      this.upvotedBy = [...data.upvotedBy];
      this.onUpdate?.(this);
      return true;
    } catch (error) {
      this.upvotes = previousUpvotes;
      this.upvotedBy = previousUpvotedBy;
      this.onUpdate?.(this);
      
      return false;
    }
  }

  async toggleUpvote(userId: string): Promise<boolean> {
    if (this.hasUpvoted(userId)) {
      return await this.removeUpvote(userId);
    } else {
      return await this.upvote(userId);
    }
  }

  toJSON(): ProductData {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      upvotes: this.upvotes,
      upvotedBy: [...this.upvotedBy],
      genre: this.genre,
      tags: [...this.tags],
      readme: this.readme,
      images: [...this.images],
      link: this.link,
      logo: this.logo,

      launchDate: this.launchDate,
      status: this.status,
      reports: [...this.reports],
      reviewNotes: this.reviewNotes,
      subredditId: this.subredditId,
      subredditName: this.subredditName,
      authorId: this.authorId,
      authorName: this.authorName,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
