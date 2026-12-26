import { SchemasInitializer } from './schemas.initializer';

function createSchemasService({ rows = [] } = {}) {
  return {
    entities: jest.fn((items) =>
      items.flatMap(({ entities }) => entities)
    ),
    dataSourceService: {
      save: jest.fn(),
      dataSource: {
        query: jest.fn(async () => rows),
      },
    },
  };
}

describe('SchemasInitializer', () => {
  it('registers schema entities from the database on init', async () => {
    const schemasService = createSchemasService({
      rows: [{ entities: "[{ name: 'user', columns: {} }]" }],
    });
    const initializer = new SchemasInitializer(schemasService);

    await initializer.onModuleInit();

    expect(schemasService.entities).toHaveBeenCalledWith([
      { entities: [{ name: 'user', columns: {} }] },
    ]);
    expect(schemasService.dataSourceService.save).toHaveBeenCalledWith([
      { name: 'user', columns: {} },
    ]);
  });

  it('registers nothing when the schema table is missing', async () => {
    const schemasService = createSchemasService();
    schemasService.dataSourceService.dataSource.query.mockRejectedValue(
      new Error('no such table: schema')
    );
    const initializer = new SchemasInitializer(schemasService);

    await initializer.onModuleInit();

    expect(schemasService.entities).toHaveBeenCalledWith([]);
    expect(schemasService.dataSourceService.save).toHaveBeenCalledWith([]);
  });

  it('queries schema entities with the schema query', async () => {
    const schemasService = createSchemasService({
      rows: [{ entities: '[]' }],
    });
    const initializer = new SchemasInitializer(schemasService);

    await initializer.findSchemaEntities();

    expect(schemasService.dataSourceService.dataSource.query).toHaveBeenCalledWith(
      'select entities from schema'
    );
  });
});
