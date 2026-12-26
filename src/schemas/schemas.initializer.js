import { Dependencies } from '@nestjs/common';

@Dependencies('SCHEMAS_SERVICE')
export class SchemasInitializer {
  constructor(schemasService) {
    this.schemasService = schemasService;
  }

  async onModuleInit() {
    const rows = await this.findSchemaEntities();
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
