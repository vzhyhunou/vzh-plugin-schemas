import { Dependencies } from '@nestjs/common';
import { BaseSchemasService } from './base.schemas.service';

const SCHEMA = 'schema';

@Dependencies('DATASOURCE_SERVICE')
export class SchemasService extends BaseSchemasService {
  constructor(dataSourceService) {
    super(dataSourceService);
  }
}
