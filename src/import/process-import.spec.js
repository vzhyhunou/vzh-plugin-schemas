import { processImport } from './process-import';

function createImportService() {
  return { resources: jest.fn() };
}

function createSchemasService() {
  return {
    save: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    findColumns: jest.fn().mockResolvedValue({ user: ['id', 'name'] }),
  };
}

function createLogger() {
  return { log: jest.fn() };
}

describe('processImport', () => {
  let importService;
  let schemasService;
  let logger;

  beforeEach(async () => {
    importService = createImportService();
    schemasService = createSchemasService();
    logger = createLogger();
    importService.resources
      .mockImplementationOnce(async (filter, consume) => {
        if (filter('schema', 'schema')) {
          await consume('schema', {
            id: 'schema',
            entities: ["({ name: 'schema' })"],
          });
        }
      })
      .mockImplementationOnce(async (filter, consume) => {
        if (filter('schema', 'user')) {
          await consume('schema', {
            id: 'user',
            entities: ["({ name: 'user', columns: { id: {}, name: {} } })"],
          });
        }
      })
      .mockImplementationOnce(async (filter, consume) => {
        if (filter('user', 'alice')) {
          await consume('user', {
            id: 1,
            name: 'Alice',
            unknown: 'value',
          });
        }
      })
      .mockImplementationOnce(async (filter, consume) => {
        if (filter('user', 'alice')) {
          await consume('user', { id: 1, name: 'Alice' });
        }
      });
  });

  it('saves the schema resource itself first', async () => {
    await processImport(importService, schemasService, logger);

    expect(schemasService.save).toHaveBeenCalledWith('schema', {
      id: 'schema',
      entities: ["({ name: 'schema' })"],
    });
    expect(schemasService.save).toHaveBeenCalledTimes(1);
  });

  it('creates other schema resources second', async () => {
    await processImport(importService, schemasService, logger);

    expect(schemasService.create).toHaveBeenCalledWith('schema', {
      id: 'user',
      entities: ["({ name: 'user', columns: { id: {}, name: {} } })"],
    });
  });

  it('creates data items filtered by the schema columns third', async () => {
    schemasService.findColumns.mockResolvedValue({ user: ['id', 'name'] });

    await processImport(importService, schemasService, logger);

    expect(schemasService.findColumns).toHaveBeenCalled();
    expect(schemasService.create).toHaveBeenCalledWith('user', {
      id: 1,
      name: 'Alice',
    });
  });

  it('updates data items last', async () => {
    await processImport(importService, schemasService, logger);

    expect(schemasService.update).toHaveBeenCalledWith('user', {
      id: 1,
      name: 'Alice',
    });
  });

  it('logs every import phase', async () => {
    await processImport(importService, schemasService, logger);

    expect(logger.log).toHaveBeenCalledTimes(4);
    expect(logger.log).toHaveBeenNthCalledWith(1, 'Import [1/4]');
    expect(logger.log).toHaveBeenNthCalledWith(4, 'Import [4/4]');
  });

  it('reads resources exactly four times', async () => {
    await processImport(importService, schemasService, logger);

    expect(importService.resources).toHaveBeenCalledTimes(4);
  });
});
