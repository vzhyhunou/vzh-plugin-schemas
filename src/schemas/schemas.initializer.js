import { Dependencies, Logger } from '@nestjs/common';
import { processImport } from '../import/process-import';

@Dependencies('IMPORT_SERVICE', 'SCHEMAS_SERVICE')
export class SchemasInitializer {
  constructor(importService, schemasService) {
    this.importService = importService;
    this.schemasService = schemasService;
  }

  async onModuleInit() {
    const rows = await this.findSchemaEntities();
    if (!rows.length) {
      await processImport(this.importService, this.schemasService, new Logger(SchemasInitializer.name));
      return;
    }
    const items = rows.map(({ entities }) => ({
      entities: new Function(`return ${entities}`)()
    }));
    const entities = this.schemasService.entities(items);
    await this.schemasService.dataSourceService.save(entities);
  }

  async findSchemaEntities() {
    try {
      return await this.schemasService.dataSourceService.dataSource.query(
        'select entities from schema'
      );
    } catch (e) {
      return [];
    }
  }
}
