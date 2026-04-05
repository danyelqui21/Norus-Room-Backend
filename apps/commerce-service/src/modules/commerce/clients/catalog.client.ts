import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CatalogClient {
  private readonly baseUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    this.baseUrl = config.get('CATALOG_SERVICE_URL', 'http://localhost:3011/api/v1');
  }

  async getProduct(id: string): Promise<any> {
    const { data } = await firstValueFrom(this.http.get(`${this.baseUrl}/products/${id}`));
    return data;
  }

  async getBundle(id: string): Promise<any> {
    const { data } = await firstValueFrom(this.http.get(`${this.baseUrl}/bundles/${id}`));
    return data;
  }
}
