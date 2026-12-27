import { SchemasInitializer } from './schemas.initializer';

function createImportService() {
  return { resources: jest.fn() };
}

function createSchemasService({ rows = [] } = {}) {
  return {
    entities: jest.fn((items) =>
      items.flatMap(({ entities }) => entities)
    ),
    save: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    findColumns: jest.fn().mockResolvedValue({ user: ['id', 'name'] }),
    dataSourceService: {
      save: jest.fn(),
      dataSource: {
        query: jest.fn(async () => rows),
      },
    },
  };
}

describe('SchemasInitializer', () => {
  it('restores schema entities from the database on init', async () => {
    const importService = createImportService();
    const schemasService = createSchemasService({
      rows: [{ entities: "[{ name: 'user', columns: {} }]" }],
    });
    const initializer = new SchemasInitializer(
      importService,
      schemasService
    );

    await initializer.onModuleInit();

    expect(schemasService.entities).toHaveBeenCalledWith([
      { entities: [{ name: 'user', columns: {} }] },
    ]);
    expect(schemasService.dataSourceService.save).toHaveBeenCalledWith([
      { name: 'user', columns: {} },
    ]);
    expect(importService.resources).not.toHaveBeenCalled();
  });

  it('runs the import pipeline when there are no schema rows', async () => {
    const schemasService = createSchemasService();
    schemasService.dataSourceService.dataSource.query.mockRejectedValue(
      new Error('no such table: schema')
    );
    const importService = createImportService();
    const initializer = new SchemasInitializer(
      importService,
      schemasService
    );

    await initializer.onModuleInit();

    expect(importService.resources).toHaveBeenCalledTimes(4);
    expect(schemasService.findColumns).toHaveBeenCalled();
    expect(schemasService.entities).not.toHaveBeenCalled();
    expect(schemasService.dataSourceService.save).not.toHaveBeenCalled();
  });

  it('runs the import pipeline when there are no schema rows', async () => {
    const importService = createImportService();
    const schemasService = createSchemasService();
    const initializer = new SchemasInitializer(
      importService,
      schemasService
    );

    await initializer.onModuleInit();

    expect(importService.resources).toHaveBeenCalledTimes(4);
    expect(schemasService.findColumns).toHaveBeenCalled();
  });

  it('queries schema entities with the schema query', async () => {
    const schemasService = createSchemasService({
      rows: [{ entities: '[]' }],
    });
    const initializer = new SchemasInitializer(
      createImportService(),
      schemasService
    );

    await initializer.findSchemaEntities();

    expect(schemasService.dataSourceService.dataSource.query).toHaveBeenCalledWith(
      'select entities from schema'
    );
  });
});
