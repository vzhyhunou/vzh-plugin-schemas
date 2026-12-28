import { Test } from '@nestjs/testing';
import request from 'supertest';
import { SchemasModule } from '../../src/schemas/schemas.module';
import {
  ConflictException as ServiceConflictException,
  NotFoundException as ServiceNotFoundException,
} from '../../src/schemas/schemas.exception';

const SCHEMAS_SERVICE = 'SCHEMAS_SERVICE';

function createSchemasService() {
  return {
    create: jest.fn(),
    update: jest.fn(),
    removeById: jest.fn(),
    removeByIdIn: jest.fn(),
    findAll: jest.fn().mockResolvedValue({
      content: [],
      page: { totalElements: 0 },
    }),
    findByIdIn: jest.fn(),
    findById: jest.fn(),
    findSchemaEntities: jest.fn().mockResolvedValue([]),
    findColumns: jest.fn().mockResolvedValue({}),
    registerEntities: jest.fn(),
    entities: jest.fn(() => []),
    dataSourceService: {
      save: jest.fn(),
      remove: jest.fn(),
      dataSource: { query: jest.fn().mockResolvedValue([]) },
    },
  };
}

describe('SchemasModule http', () => {
  let app;
  let schemasService;

  beforeEach(async () => {
    schemasService = createSchemasService();
    const moduleRef = await Test.createTestingModule({
      imports: [
        {
          module: SchemasModule,
          providers: [
            {
              provide: 'IMPORT_SERVICE',
              useValue: { resources: jest.fn() },
            },
          ],
          exports: ['IMPORT_SERVICE'],
        },
      ],
    })
      .overrideProvider(SCHEMAS_SERVICE)
      .useValue(schemasService)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates an item from the request dto', async () => {
    schemasService.create.mockResolvedValue({ id: 1 });

    const response = await request(app.getHttpServer())
      .post('/api/resource/user')
      .send({ dto: { name: 'Alice' } })
      .expect(201);

    expect(response.body).toEqual({ id: 1 });
    expect(schemasService.create).toHaveBeenCalledWith('user', {
      name: 'Alice',
    });
  });

  it('updates an item from the request dto', async () => {
    schemasService.update.mockResolvedValue({ id: 1, name: 'Bob' });

    const response = await request(app.getHttpServer())
      .put('/api/resource/user/1')
      .send({ dto: { id: 1, name: 'Bob' } })
      .expect(200);

    expect(response.body).toEqual({ id: 1, name: 'Bob' });
    expect(schemasService.update).toHaveBeenCalledWith('user', {
      id: 1,
      name: 'Bob',
    });
  });

  it('removes an item by the id path param', async () => {
    schemasService.removeById.mockResolvedValue({ id: '1' });

    const response = await request(app.getHttpServer())
      .delete('/api/resource/user/1')
      .expect(200);

    expect(response.body).toEqual({ id: '1' });
    expect(schemasService.removeById).toHaveBeenCalledWith('user', '1');
  });

  it('removes items by the id query list', async () => {
    schemasService.removeByIdIn.mockResolvedValue([{ id: '1' }, { id: '2' }]);

    const response = await request(app.getHttpServer())
      .delete('/api/resource/user?ids=1&ids=2')
      .expect(200);

    expect(response.body).toEqual([{ id: '1' }, { id: '2' }]);
    expect(schemasService.removeByIdIn).toHaveBeenCalledWith('user', [
      '1',
      '2',
    ]);
  });

  it('lists items with filters and ordering', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/resource/user?name=Alice&active=true&page=1&size=5&sort=name,asc')
      .expect(200)
      .expect('Content-Type', /json/);

    expect(response.body).toEqual({ content: [], page: { totalElements: 0 } });
    expect(schemasService.findAll).toHaveBeenCalledWith('user', {
      page: 1,
      size: 5,
      sort: { name: 'asc' },
      name: 'Alice',
      active: 'true',
    });
  });

  it('returns items by the id query list', async () => {
    schemasService.findByIdIn.mockResolvedValue([{ id: '1' }]);

    const response = await request(app.getHttpServer())
      .get('/api/resource/user?ids=1')
      .expect(200);

    expect(response.body).toEqual([{ id: '1' }]);
    expect(schemasService.findByIdIn).toHaveBeenCalledWith('user', ['1']);
    expect(schemasService.findAll).not.toHaveBeenCalled();
  });

  it('responds with 404 when the item is not found', async () => {
    schemasService.findById.mockRejectedValue(new ServiceNotFoundException());

    const response = await request(app.getHttpServer())
      .get('/api/resource/user/42')
      .expect(404)
      .expect('Content-Type', /json/);

    expect(response.body.statusCode).toBe(404);
    expect(schemasService.findById).toHaveBeenCalledWith('user', '42');
  });

  it('responds with 409 when the item conflicts', async () => {
    schemasService.create.mockRejectedValue(new ServiceConflictException());

    const response = await request(app.getHttpServer())
      .post('/api/resource/user')
      .send({ dto: {} })
      .expect(409)
      .expect('Content-Type', /json/);

    expect(response.body.statusCode).toBe(409);
  });
});
