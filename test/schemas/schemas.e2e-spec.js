import { Test } from '@nestjs/testing';
import { SchemasModule } from '../../src/schemas/schemas.module';
import { SchemasService } from '../../src/schemas/schemas.service';

function createDataSourceService() {
  return { getRepository: jest.fn(), save: jest.fn(), remove: jest.fn() };
}

function createImportService() {
  return { resources: jest.fn() };
}

describe('SchemasModule', () => {
  let moduleRef;
  let service;
  let dataSourceService;

  beforeEach(async () => {
    dataSourceService = createDataSourceService();
    moduleRef = await Test.createTestingModule({
      imports: [
        {
          module: SchemasModule,
          providers: [
            {
              provide: 'DATASOURCE_SERVICE',
              useValue: dataSourceService,
            },
            {
              provide: 'IMPORT_SERVICE',
              useValue: createImportService(),
            },
          ],
          exports: ['DATASOURCE_SERVICE', 'IMPORT_SERVICE'],
        },
      ],
    }).compile();

    service = moduleRef.get('SCHEMAS_SERVICE');
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('resolves SCHEMAS_SERVICE with the data source service', () => {
    expect(service).toBeInstanceOf(SchemasService);
    expect(service.dataSourceService).toBe(dataSourceService);
  });
});
